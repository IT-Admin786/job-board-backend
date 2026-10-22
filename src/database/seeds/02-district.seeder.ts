import type { DataSource } from 'typeorm';
import type { Seeder, SeederFactoryManager } from 'typeorm-extension';

import { US_SCHOOL_DISTRICTS } from '@/database/data/us-school-districts.data';
import { AddressEntity } from '@/school/addresses/entity';
import { DistrictEntity } from '@/school/districts/entity';

/**
 * Creates one district per curated US school district, linked to its office
 * address seeded in AddressSeeder (matched by street + zip code).
 * Re-runnable: skips districts that already exist by name.
 */
export class DistrictSeeder implements Seeder {
  async run(dataSource: DataSource, factoryManager: SeederFactoryManager) {
    const addressRepository = dataSource.getRepository(AddressEntity);
    const districtRepository = dataSource.getRepository(DistrictEntity);
    const districtFactory = factoryManager.get(DistrictEntity);

    for (const districtSeed of US_SCHOOL_DISTRICTS) {
      const existingDistrict = await districtRepository.findOne({
        where: { name: districtSeed.name },
      });

      if (existingDistrict) {
        continue;
      }

      const address = await addressRepository.findOne({
        where: {
          addressLine1: districtSeed.addressLine1,
          zipCode: districtSeed.zipCode,
        },
      });

      if (!address) {
        continue;
      }

      await districtFactory
        .setMeta({ name: districtSeed.name, addressId: address.addressId })
        .save();
    }
  }
}
