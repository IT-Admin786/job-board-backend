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
   */
  async findOrCreateByName(name: string) {
    const existing = await this.languageRepository.findOne({ name });
    if (existing) return existing;

    try {
      return await this.create({ name });
    } catch (error) {
      // Another concurrent call may have created it between our lookup and
      // our create attempt — re-resolve rather than fail the caller.
      if (error instanceof ConflictException) {
        const createdConcurrently = await this.languageRepository.findOne({
          name,
        });
        if (createdConcurrently) return createdConcurrently;
      }
      throw error;
    }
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
