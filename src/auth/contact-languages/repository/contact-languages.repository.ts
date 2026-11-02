import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';

import { FindContactLanguageDto } from '@/auth/contact-languages/dto';
import { ContactLanguageEntity } from '@/auth/contact-languages/entity';
import {
  ContactLanguageCreate,
  ContactLanguageFindOne,
  ContactLanguageImport,
  ContactLanguageUpdate,
} from '@/auth/contact-languages/types';
import { BULK_INSERT_CHUNK_SIZE } from '@/shared/constants';
import { paginate } from '@/shared/utils';

@Injectable()
export class ContactLanguageRepository {
  constructor(
    @InjectRepository(ContactLanguageEntity, 'postgres')
    private readonly repository: Repository<ContactLanguageEntity>,
  ) {}

  async findAll(dto: FindContactLanguageDto) {
    const queryBuilder = this.repository.createQueryBuilder('contactLanguage');

    if (dto.contactId) {
      queryBuilder.andWhere('contactLanguage.contactId = :contactId', {
        contactId: dto.contactId,
      });
    }

    queryBuilder
      .addSelect('contactLanguage.createdAt')
      .orderBy('contactLanguage.createdAt', 'DESC');

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  findById(contactLanguageId: string) {
    return this.repository.findOne({ where: { contactLanguageId } });
  }

  // Includes soft-deleted rows: the (contact_id, language_name) unique index
  // isn't partial, so a deleted language still holds its name.
  async findOne(dto: ContactLanguageFindOne, ignoreId?: string) {
    const queryBuilder = this.repository
      .createQueryBuilder('contactLanguage')
      .withDeleted()
      .addSelect('contactLanguage.deletedAt')
      .where('contactLanguage.contactId = :contactId', {
        contactId: dto.contactId,
      })
      .andWhere('contactLanguage.languageName = :languageName', {
        languageName: dto.languageName,
      });

    if (ignoreId) {
      queryBuilder.andWhere('contactLanguage.contactLanguageId != :ignoreId', {
        ignoreId,
      });
    }

    return queryBuilder.getOne();
  }

  findAllForContact(contactId: string) {
    return this.repository.find({ where: { contactId } });
  }

  findAllForContactOrdered(contactId: string) {
    return this.repository.find({
      where: { contactId },
      order: { createdAt: 'ASC' },
    });
  }

  findManyForContact(contactId: string, contactLanguageIds: string[]) {
    return this.repository.find({
      where: { contactId, contactLanguageId: In(contactLanguageIds) },
    });
  }

  // Includes soft-deleted rows for the same reason as findOne.
  findByLanguageNames(contactId: string, languageNames: string[]) {
    return this.repository
      .createQueryBuilder('contactLanguage')
      .withDeleted()
      .addSelect('contactLanguage.deletedAt')
      .where('contactLanguage.contactId = :contactId', { contactId })
      .andWhere('contactLanguage.languageName IN (:...languageNames)', {
        languageNames,
      })
      .getMany();
  }

  build(dto: ContactLanguageCreate) {
    return this.repository.create(dto);
  }

  assign(language: ContactLanguageEntity, dto: ContactLanguageUpdate) {
    return this.repository.merge(language, dto);
  }

  // Restores the given soft-deleted rows and saves the whole array in one
  // transaction.
  saveMany(languages: ContactLanguageEntity[], restoreIds: string[] = []) {
    return this.repository.manager.transaction(async (manager) => {
      const repository = manager.getRepository(ContactLanguageEntity);

      if (restoreIds.length > 0) {
        await repository.restore({ contactLanguageId: In(restoreIds) });
      }

      return repository.save(languages);
    });
  }

  deleteMany(contactLanguageIds: string[]) {
    return this.repository.softDelete({
      contactLanguageId: In(contactLanguageIds),
    });
  }

  async create(dto: ContactLanguageCreate) {
    const newLanguage = this.repository.create(dto);
    return this.repository.save(newLanguage);
  }

  // Single multi-row INSERT ... ON CONFLICT DO NOTHING for every new
  // contact-language row at once (see ResumeService.syncLanguages) — relies
  // on the UNIQUE(contact_id, language_name) index (see ContactLanguageEntity)
  // so a row that collides with one already created (by this same call's
  // caller-side de-dup, or a concurrent request) is skipped rather than
  // aborting the whole batch.
  async bulkCreate(data: Partial<ContactLanguageEntity>[]): Promise<void> {
    if (data.length === 0) return;

    await this.repository
      .createQueryBuilder()
      .insert()
      .into(ContactLanguageEntity)
      .values(data)
      .orIgnore()
      .execute();
  }

  async update(language: ContactLanguageEntity, dto: ContactLanguageUpdate) {
    this.repository.merge(language, dto);
    return this.repository.save(language);
  }

  // Brings back a soft-deleted row with the new data, since its name still
  // holds the unique index.
  async restore(language: ContactLanguageEntity, dto: ContactLanguageUpdate) {
    await this.repository.restore({
      contactLanguageId: language.contactLanguageId,
    });

    this.repository.merge(language, { ...dto, deletedAt: null });
    return this.repository.save(language);
  }

  async delete(contactLanguageId: string) {
    return this.repository.softDelete({ contactLanguageId });
  }

  // ====== Bulk contact import ======

  // Rows of the given contacts, soft-deleted ones included.
  findAllByContactIdsWithDeleted(contactIds: string[], manager: EntityManager) {
    return manager
      .getRepository(ContactLanguageEntity)
      .createQueryBuilder('contactLanguage')
      .withDeleted()
      .addSelect('contactLanguage.deletedAt')
      .where('contactLanguage.contactId IN (:...contactIds)', { contactIds })
      .getMany();
  }

  // One INSERT per chunk of rows.
  async insertMany(rows: ContactLanguageImport[], manager: EntityManager) {
    const repository = manager.getRepository(ContactLanguageEntity);

    await repository.save(repository.create(rows), {
      chunk: BULK_INSERT_CHUNK_SIZE,
    });
  }

  // Saves rows changed and restored by the import.
  restoreMany(rows: ContactLanguageEntity[], manager: EntityManager) {
    return manager
      .getRepository(ContactLanguageEntity)
      .save(rows, { chunk: BULK_INSERT_CHUNK_SIZE });
  }
}
