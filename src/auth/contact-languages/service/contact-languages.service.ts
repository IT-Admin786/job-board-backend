import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';

import {
  CreateContactLanguageDto,
  DeleteManyContactLanguagesDto,
  FindContactLanguageDto,
  UpdateContactLanguageDto,
  UpsertManyContactLanguagesDto,
} from '@/auth/contact-languages/dto';
import { ContactLanguageEntity } from '@/auth/contact-languages/entity';
import { ContactLanguageRepository } from '@/auth/contact-languages/repository';
import { ContactLanguageImport } from '@/auth/contact-languages/types';
import { ContactsService } from '@/auth/contacts/service';
import { LanguagesService } from '@/common/languages/service';
import { ImportSkippedRow, ImportWriteResult } from '@/shared/types';

@Injectable()
export class ContactLanguagesService {
  constructor(
    private readonly contactLanguageRepository: ContactLanguageRepository,
    private readonly contactsService: ContactsService,
    private readonly languagesService: LanguagesService,
  ) {}

  // Used by ResumeService.syncLanguages to check for rows already present
  // for a contact before appending parser-confirmed entries.
  findAllForContact(contactId: string) {
    return this.contactLanguageRepository.findAllForContact(contactId);
  }

  // Used by ResumeService.syncLanguages — one INSERT for every new
  // contact-language row instead of one per language.
  bulkCreateRecords(data: Partial<ContactLanguageEntity>[]): Promise<void> {
    return this.contactLanguageRepository.bulkCreate(data);
  }

  async findAll(dto: FindContactLanguageDto) {
    const [languages, total] =
      await this.contactLanguageRepository.findAll(dto);

    return { data: languages, total };
  }

  async findById(contactLanguageId: string) {
    const language =
      await this.contactLanguageRepository.findById(contactLanguageId);

    if (!language) {
      throw new NotFoundException('Contact language not found');
    }

    return language;
  }

  // A soft-deleted row for the same language is restored instead, so a
  // removed language can be added back.
  async create(dto: CreateContactLanguageDto) {
    await this.contactsService.findOneById(dto.contactId);

    const { name: languageName } = await this.languagesService.findById(
      dto.languageId,
    );

    const existingLanguage = await this.contactLanguageRepository.findOne({
      contactId: dto.contactId,
      languageName,
    });

    if (existingLanguage && !existingLanguage.deletedAt) {
      throw new ConflictException('Language already added for this contact');
    }

    if (existingLanguage) {
      return this.contactLanguageRepository.restore(existingLanguage, {
        ...dto,
        languageName,
      });
    }

    return this.contactLanguageRepository.create({ ...dto, languageName });
  }

  async update(contactLanguageId: string, dto: UpdateContactLanguageDto) {
    const language = await this.findById(contactLanguageId);

    if (!dto.languageId || dto.languageId === language.languageId) {
      return this.contactLanguageRepository.update(language, dto);
    }

    const { name: languageName } = await this.languagesService.findById(
      dto.languageId,
    );

    await this.checkExistingLanguage(
      language.contactId,
      languageName,
      contactLanguageId,
    );

    return this.contactLanguageRepository.update(language, {
      ...dto,
      languageName,
    });
  }

  // Creates rows without an id and replaces rows with one, all in one
  // transaction, then returns the contact's full list. A new language that
  // matches a soft-deleted row restores that row instead of inserting.
  async upsertMany({ contactId, languages }: UpsertManyContactLanguagesDto) {
    await this.contactsService.findOneById(contactId);

    const languageIds: string[] = [];
    const commonLanguageIds: Set<string> = new Set();

    for (const language of languages) {
      if (language.contactLanguageId)
        languageIds.push(language.contactLanguageId);
      commonLanguageIds.add(language.languageId);
    }

    const existingLanguages = await this.findLanguagesForContact(
      contactId,
      languageIds,
    );

    const languageNames = await this.getLanguageNames([...commonLanguageIds]);
    const names = languages.map(
      ({ languageId }) => languageNames.get(languageId) ?? '',
    );

    this.checkDuplicateLanguages(names);

    const rowsWithSameNames =
      await this.contactLanguageRepository.findByLanguageNames(
        contactId,
        names,
      );
    const batchIds = new Set(languageIds);
    const existingLanguagesById = new Map(
      existingLanguages.map((language) => [
        language.contactLanguageId,
        language,
      ]),
    );
    const restoreIds: string[] = [];

    const entities = languages.map(({ contactLanguageId, ...language }) => {
      const languageName = languageNames.get(language.languageId) ?? '';
      const data = { ...language, languageName };
      const holder = rowsWithSameNames.find(
        (row) =>
          row.languageName === languageName &&
          row.contactLanguageId !== contactLanguageId,
      );
      const isHolderInBatch =
        holder && !holder.deletedAt && batchIds.has(holder.contactLanguageId);

      if (contactLanguageId) {
        if (holder && !isHolderInBatch) {
          this.throwLanguageConflict(holder.deletedAt);
        }

        const existingLanguage = existingLanguagesById.get(contactLanguageId);

        return this.contactLanguageRepository.assign(existingLanguage!, data);
      }

      if (holder?.deletedAt) {
        restoreIds.push(holder.contactLanguageId);
        holder.deletedAt = null;

        return this.contactLanguageRepository.assign(holder, data);
      }

      if (holder && !isHolderInBatch) {
        this.throwLanguageConflict(null);
      }

      return this.contactLanguageRepository.build({ ...data, contactId });
    });

    await this.contactLanguageRepository.saveMany(entities, restoreIds);

    return this.contactLanguageRepository.findAllForContactOrdered(contactId);
  }

  async deleteManyForContact({
    contactId,
    contactLanguageIds,
  }: DeleteManyContactLanguagesDto) {
    await this.findLanguagesForContact(contactId, contactLanguageIds);

    return this.contactLanguageRepository.deleteMany(contactLanguageIds);
  }

  async delete(contactLanguageId: string) {
    await this.findById(contactLanguageId);

    return this.contactLanguageRepository.delete(contactLanguageId);
  }

  // Bulk contact import (see ContactsImporter). A language the contact
  // already has - soft-deleted ones included - is skipped with the reason,
  // as is a language repeated in the file.
  async importMany(
    rows: ContactLanguageImport[],
    manager: EntityManager,
  ): Promise<ImportWriteResult> {
    const skipped: ImportSkippedRow[] = [];
    if (rows.length === 0) return { created: 0, skipped };

    const contactIds = new Set<string>();
    for (const row of rows) {
      contactIds.add(row.contactId);
    }

    const existing =
      await this.contactLanguageRepository.findAllByContactIdsWithDeleted(
        [...contactIds],
        manager,
      );

    const existingByKey = new Map<string, ContactLanguageEntity>();
    for (const language of existing) {
      existingByKey.set(this.importKey(language), language);
    }

    const seen = new Set<string>();
    const newRows: ContactLanguageImport[] = [];

    for (const [index, row] of rows.entries()) {
      const key = this.importKey(row);
      const existingLanguage = existingByKey.get(key);

      if (seen.has(key)) {
        skipped.push({
          index,
          message: `An earlier row already adds ${row.languageName} for this contact.`,
        });
      } else if (existingLanguage?.deletedAt) {
        skipped.push({
          index,
          message: `${row.languageName} was deleted from this contact's languages.`,
        });
      } else if (existingLanguage) {
        skipped.push({
          index,
          message: `${row.languageName} is already one of this contact's languages.`,
        });
      } else {
        newRows.push(row);
      }

      seen.add(key);
    }

    await this.contactLanguageRepository.insertMany(newRows, manager);

    return { created: newRows.length, skipped };
  }

  // ====== Helper functions ======

  importKey(language: { contactId: string; languageName: string }) {
    return `${language.contactId}|${language.languageName.toLowerCase()}`;
  }

  async findLanguagesForContact(contactId: string, languageIds: string[]) {
    if (languageIds.length === 0) return [];

    const languages = await this.contactLanguageRepository.findManyForContact(
      contactId,
      languageIds,
    );

    if (languages.length !== new Set(languageIds).size) {
      throw new NotFoundException(
        'Some languages were not found for this contact',
      );
    }

    return languages;
  }

  async getLanguageNames(languageIds: string[]) {
    const languages = await this.languagesService.findByIds(languageIds);

    return new Map(
      languages.map((language) => [language.languageId, language.name]),
    );
  }

  checkDuplicateLanguages(languageNames: string[]) {
    const duplicates = languageNames.filter(
      (name, index) => languageNames.indexOf(name) !== index,
    );

    if (duplicates.length) {
      throw new BadRequestException(
        `Duplicate languages in request: ${[...new Set(duplicates)].join(', ')}`,
      );
    }
  }

  throwLanguageConflict(deletedAt: Date | null): never {
    if (deletedAt) {
      throw new ConflictException(
        'A deleted entry for this language exists for this contact',
      );
    }

    throw new ConflictException('Language already added for this contact');
  }

  async checkExistingLanguage(
    contactId: string,
    languageName: string,
    ignoreId?: string,
  ) {
    const language = await this.contactLanguageRepository.findOne(
      { contactId, languageName },
      ignoreId,
    );

    if (!language) return;

    if (language.deletedAt) {
      throw new ConflictException(
        'A deleted entry for this language exists for this contact',
      );
    }

    throw new ConflictException('Language already added for this contact');
  }
}
