import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateLanguageDto,
  FindLanguageDto,
  UpdateLanguageDto,
} from '@/common/languages/dto';
import { LanguageEntity } from '@/common/languages/entity';
import { LanguageRepository } from '@/common/languages/repository';
import { LanguageFindOne } from '@/common/languages/types';

@Injectable()
export class LanguagesService {
  constructor(private readonly languageRepository: LanguageRepository) {}

  async findAll(dto: FindLanguageDto) {
    const [languages, total] = await this.languageRepository.findAll(dto);

    return { data: languages, total };
  }

  async findById(languageId: string) {
    const language = await this.languageRepository.findById(languageId);

    if (!language) {
      throw new NotFoundException('Language not found');
    }

    return language;
  }

  async findByIds(languageIds: string[]) {
    if (languageIds.length === 0) return [];

    const languages = await this.languageRepository.findByIds(languageIds);

    if (languages.length !== languageIds.length) {
      throw new NotFoundException('Some languages were not found');
    }

    return languages;
  }

  async create(dto: CreateLanguageDto) {
    await this.checkExistingLanguage({
      name: dto.name,
    });

    return await this.languageRepository.create(dto);
  }

  /**
   * Resolves a language by name (case-insensitively), auto-provisioning it
   * if this environment's database doesn't have it yet. Exists so callers
   * with a free-text language name (e.g. parsed resume data) never hardcode
   * a language_id.
   *
   * Concurrent creation is handled with an atomic INSERT ... ON CONFLICT DO
   * NOTHING (see LanguageRepository.insertIgnoringNameConflict) rather than
   * attempting an insert and re-fetching on a caught ConflictException.
   */
  async findOrCreateByName(name: string) {
    const existing = await this.languageRepository.findOne({ name });
    if (existing) return existing;

    const insertedLanguageId =
      await this.languageRepository.insertIgnoringNameConflict(name);
    if (insertedLanguageId) {
      return this.findById(insertedLanguageId);
    }

    // Our insert was skipped because a concurrent request won the race and
    // inserted this exact name first — its row is guaranteed to already be
    // committed and visible here.
    const language = await this.languageRepository.findOne({ name });
    if (!language) {
      throw new NotFoundException('Language not found');
    }

    return language;
  }

  /**
   * Bulk version of findOrCreateByName — resolves every name in one pass
   * instead of one findOne()+insert() round trip per name (see
   * ResumeService.syncLanguages). Total query count stays constant (2, or
   * 3 only when a concurrent request wins a race on a name this call also
   * tried to insert) regardless of how many names are passed.
   */
  async findOrCreateManyByNames(
    names: string[],
  ): Promise<Pick<LanguageEntity, 'languageId' | 'name'>[]> {
    const uniqueNames = [
      ...new Set(names.map((name) => name.trim()).filter(Boolean)),
    ];
    if (uniqueNames.length === 0) return [];

    const existing = await this.languageRepository.findAllByNames(uniqueNames);
    const existingLowerNames = new Set(
      existing.map((language) => language.name.toLowerCase()),
    );

    const missingNames = uniqueNames.filter(
      (name) => !existingLowerNames.has(name.toLowerCase()),
    );
    if (missingNames.length === 0) return existing;

    const inserted =
      await this.languageRepository.bulkInsertIgnoringNameConflict(
        missingNames,
      );
    const insertedLowerNames = new Set(
      inserted.map((language) => language.name.toLowerCase()),
    );

    // A name neither pre-existing nor returned by our own insert lost a
    // race to a concurrent request that inserted it first — its row is
    // guaranteed to already be committed and visible now.
    const stillMissingNames = missingNames.filter(
      (name) => !insertedLowerNames.has(name.toLowerCase()),
    );
    const resolvedConflicts =
      stillMissingNames.length > 0
        ? await this.languageRepository.findAllByNames(stillMissingNames)
        : [];

    return [...existing, ...inserted, ...resolvedConflicts];
  }

  async update(languageId: string, dto: UpdateLanguageDto) {
    const language = await this.findById(languageId);

    await this.checkExistingLanguage(
      {
        name: dto.name,
      },
      language.languageId,
    );

    return this.languageRepository.update(language, dto);
  }

  async delete(languageId: string) {
    const language = await this.findById(languageId);
    return this.languageRepository.delete(language);
  }

  async restore(languageId: string) {
    const language = await this.languageRepository.findById(languageId, true);

    if (!language) {
      throw new NotFoundException('Language not found');
    }

    return this.languageRepository.restore(language);
  }

  // ====== Helper functions ======

  async checkExistingLanguage(params: LanguageFindOne, ignoreId?: string) {
    const existingLanguage = await this.languageRepository.findOne(
      params,
      ignoreId,
    );

    if (existingLanguage !== null) {
      throw new ConflictException(`Language with same name already exists`);
    }
  }
}
