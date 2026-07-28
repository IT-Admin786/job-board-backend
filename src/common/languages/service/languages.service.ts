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
    const existingLanguage = await this.languageRepository.findOne({
      name: dto.name,
    });

    if (existingLanguage !== null) {
      throw new ConflictException(`Language with same name already exists`);
    }

    return await this.languageRepository.create(dto);
  }

  async update(languageId: string, dto: UpdateLanguageDto) {
    const language = await this.languageRepository.findById(languageId);

    if (!language) {
      throw new NotFoundException('Language not found');
    }

    return this.languageRepository.update(language, dto);
  }

  async delete(languageId: string) {
    const language = await this.languageRepository.findById(languageId);

    if (!language) {
      throw new NotFoundException('Language not found');
    }

    return this.languageRepository.delete(language);
  }

  async restore(languageId: string) {
    const language = await this.languageRepository.findById(languageId, true);

    if (!language) {
      throw new NotFoundException('Language not found');
    }

    return this.languageRepository.restore(language);
  }
}
