import { faker } from '@faker-js/faker';
import type { DataSource } from 'typeorm';
import type { Seeder, SeederFactoryManager } from 'typeorm-extension';

import { US_SCHOOL_DISTRICTS } from '@/database/data/us-school-districts.data';
import { DistrictEntity } from '@/school/districts/entity';
import { SchoolEntity } from '@/school/schools/entity';

/**
 * Creates 2-4 schools for each district seeded in DistrictSeeder, sharing the
 * district's address.
 * Re-runnable: skips districts that already have seeded schools.
 */
export class SchoolSeeder implements Seeder {
  async run(dataSource: DataSource, factoryManager: SeederFactoryManager) {
    const districtRepository = dataSource.getRepository(DistrictEntity);
    const schoolRepository = dataSource.getRepository(SchoolEntity);
    const schoolFactory = factoryManager.get(SchoolEntity);

    for (const districtSeed of US_SCHOOL_DISTRICTS) {
      const district = await districtRepository.findOne({
        where: { name: districtSeed.name },
      });

      if (!district) {
        continue;
      }

      const existingSchoolsCount = await schoolRepository.count({
        where: { districtId: district.districtId },
      });

      if (existingSchoolsCount > 0) {
        continue;
      }

      const schoolsToCreate = faker.number.int({ min: 2, max: 4 });

      for (let i = 0; i < schoolsToCreate; i += 1) {
        await schoolFactory
          .setMeta({
            districtId: district.districtId,
            addressId: district.addressId,
            city: districtSeed.city,
          })
          .save();
      }
    }
  }
}
