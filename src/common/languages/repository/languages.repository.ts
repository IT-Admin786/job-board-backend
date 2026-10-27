import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import {
  CreateLanguageDto,
  FindLanguageDto,
  UpdateLanguageDto,
} from '@/common/languages/dto';
import { LanguageEntity } from '@/common/languages/entity';
import { LanguageFindOne } from '@/common/languages/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class LanguageRepository {
  constructor(
    @InjectRepository(LanguageEntity, 'postgres')
    private readonly repository: Repository<LanguageEntity>,
  ) {}

  async findAll(dto: FindLanguageDto) {
    const queryBuilder = this.repository.createQueryBuilder('language');

    if (dto.search) {
      queryBuilder.andWhere('language.name ILIKE :name', {
        name: `%${dto.search}%`,
      });
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return await queryBuilder.getManyAndCount();
  }

  async findOne(dto: LanguageFindOne, ignoreId?: string) {
    if (!dto.name) return null;
    const queryBuilder = this.repository.createQueryBuilder('language');

    if (dto.name) {
      queryBuilder.orWhere('language.name ILIKE :name', { name: dto.name });
    }

    if (ignoreId) {
      queryBuilder.andWhere('language.languageId <> :languageId', {
        languageId: ignoreId,
      });
    }

    return queryBuilder.getOne();
  }

  async findById(languageId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        languageId,
      },
      withDeleted,
    });
  }

  async findByIds(languageIds: string[]) {
    return this.repository.find({
      where: { languageId: In(languageIds) },
    });
  }

  async create(dto: CreateLanguageDto) {
    const newLanguage = this.repository.create(dto);
    return this.repository.save(newLanguage);
  }

  // Atomically inserts a language by name, relying on the UNIQUE constraint
  // on `name` (see LanguageEntity) — a concurrent insert of the exact same
  // name is ignored rather than throwing, so callers can safely re-fetch
  // instead of handling a unique-constraint violation. Returns undefined
  // when the insert was skipped due to a conflict.
  async insertIgnoringNameConflict(name: string): Promise<string | undefined> {
    const result = await this.repository
      .createQueryBuilder()
      .insert()
      .into(LanguageEntity)
      .values({ name })
      .orIgnore()
      .returning(['language_id'])
      .execute();

    const rows = result.raw as Array<{ language_id: string }>;
    return rows[0]?.language_id;
  }

  // One query for all names at once (case-insensitive, matching findOne's
  // own matching rule) — used by ResumeService to resolve every parsed
  // language in bulk instead of one findOne() per name.
  async findAllByNames(names: string[]): Promise<LanguageEntity[]> {
    if (names.length === 0) return [];

    return this.repository
      .createQueryBuilder('language')
      .where('LOWER(language.name) IN (:...names)', {
        names: names.map((name) => name.toLowerCase()),
      })
      .getMany();
  }

  // Bulk version of insertIgnoringNameConflict — a single multi-row INSERT
  // ... ON CONFLICT DO NOTHING, so a name that collides with a concurrently
  // inserted (or already-existing) row is skipped rather than aborting the
  // whole batch or throwing. Returns only the rows this call actually
  // inserted; callers re-fetch any name absent from the result via
  // findAllByNames() to pick up rows a concurrent request won the race on.
  async bulkInsertIgnoringNameConflict(
    names: string[],
  ): Promise<Pick<LanguageEntity, 'languageId' | 'name'>[]> {
    if (names.length === 0) return [];

    const result = await this.repository
      .createQueryBuilder()
      .insert()
      .into(LanguageEntity)
      .values(names.map((name) => ({ name })))
      .orIgnore()
      .returning(['language_id', 'name'])
      .execute();

    const rows = result.raw as Array<{ language_id: string; name: string }>;
    return rows.map((row) => ({ languageId: row.language_id, name: row.name }));
  }

  async update(language: LanguageEntity, dto: UpdateLanguageDto) {
    this.repository.merge(language, dto);
    return this.repository.save(language);
  }

  async delete(language: LanguageEntity) {
    language.deletedAt = new Date();
    return this.repository.save(language);
  }

  async restore(language: LanguageEntity) {
    language.deletedAt = null;
    return this.repository.save(language);
  }
}
