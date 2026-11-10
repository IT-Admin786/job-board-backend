import type { DataSource, Repository } from 'typeorm';
import type { Seeder, SeederFactoryManager } from 'typeorm-extension';

import { US_SCHOOL_DISTRICTS } from '@/database/data/us-school-districts.data';
import { slugify } from '@/database/utils/slugify';
import { AddressEntity } from '@/school/addresses/entity';
import { DistrictEntity } from '@/school/districts/entity';
import { SchoolEntity } from '@/school/schools/entity';

/**
 * Creates the real schools listed under each district seeded in
 * DistrictSeeder, each linked to its own address seeded in AddressSeeder
 * (matched by street + zip code).
 * Re-runnable: skips schools that already exist by name within the district.
 */
export class SchoolSeeder implements Seeder {
  async run(dataSource: DataSource, factoryManager: SeederFactoryManager) {
    const addressRepository = dataSource.getRepository(AddressEntity);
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

      for (const schoolSeed of districtSeed.schools) {
        const existingSchool = await schoolRepository.findOne({
          where: { name: schoolSeed.name, districtId: district.districtId },
        });

        if (existingSchool) {
          continue;
        }

        const address = await addressRepository.findOne({
          where: {
            addressLine1: schoolSeed.addressLine1,
            zipCode: schoolSeed.zipCode,
          },
        });

        if (!address) {
          continue;
        }

        await schoolFactory
          .setMeta({
            school: schoolSeed,
            districtName: district.name,
            districtId: district.districtId,
            addressId: address.addressId,
            slug: await this.buildUniqueSlug(
              schoolRepository,
              `${schoolSeed.name} ${schoolSeed.city} ${schoolSeed.stateCode}`,
            ),
          })
          .save();
      }
    }
  }

  private async buildUniqueSlug(
    repository: Repository<SchoolEntity>,
    value: string,
  ) {
    const baseSlug = slugify(value);
    let slug = baseSlug;
    let suffix = 1;

    while (await repository.findOne({ where: { slug } })) {
      suffix += 1;
      slug = `${baseSlug}-${suffix}`;
    }

    return slug;
  }
}
