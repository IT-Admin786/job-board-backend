import type { DataSource, EntityTarget, ObjectLiteral } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { CertificationAreaTypeEntity } from '@/common/certification-area-types/entity';
import { CertificationAreaEntity } from '@/common/certification-areas/entity';
import { LanguageEntity } from '@/common/languages/entity';
import { SchoolTypeEntity } from '@/common/school-types/entity';
import {
  CERTIFICATION_AREA_TYPES,
  CERTIFICATION_AREAS,
  LANGUAGES,
  SCHOOL_TYPES,
} from '@/database/data/common-masters.data';

/**
 * Creates the Master Management reference data: languages, school types,
 * certification area types and certification areas.
 * Re-runnable: skips names that already exist.
 */
export class CommonMasterDataSeeder implements Seeder {
  async run(dataSource: DataSource) {
    await this.createByName(dataSource, LanguageEntity, LANGUAGES);
    await this.createByName(dataSource, SchoolTypeEntity, SCHOOL_TYPES);
    await this.createByName(
      dataSource,
      CertificationAreaTypeEntity,
      CERTIFICATION_AREA_TYPES,
    );
    await this.createByName(
      dataSource,
      CertificationAreaEntity,
      CERTIFICATION_AREAS,
    );
  }

  private async createByName<T extends ObjectLiteral & { name: string }>(
    dataSource: DataSource,
    entity: EntityTarget<T>,
    names: string[],
  ) {
    const repository = dataSource.getRepository(entity);

    for (const name of names) {
      const existing = await repository.findOne({
        where: { name } as Partial<T>,
      });

      if (existing) {
        continue;
      }

      await repository.save(repository.create({ name } as T));
    }
  }
}
