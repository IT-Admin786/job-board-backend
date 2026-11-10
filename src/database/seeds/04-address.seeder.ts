import type { DataSource } from 'typeorm';
import type { Seeder, SeederFactoryManager } from 'typeorm-extension';

import { US_SCHOOL_DISTRICTS } from '@/database/data/us-school-districts.data';
import { AddressEntity } from '@/school/addresses/entity';

/**
 * Creates one address per curated US school district office and per school
 * in that district (school.addresses).
 * Re-runnable: skips addresses that already exist (matched by street + zip code).
 */
export class AddressSeeder implements Seeder {
  async run(dataSource: DataSource, factoryManager: SeederFactoryManager) {
    const addressRepository = dataSource.getRepository(AddressEntity);
    const addressFactory = factoryManager.get(AddressEntity);

    const addressSeeds = US_SCHOOL_DISTRICTS.flatMap((districtSeed) => [
      districtSeed,
      ...districtSeed.schools,
    ]);

    for (const addressSeed of addressSeeds) {
      const existingAddress = await addressRepository.findOne({
        where: {
          addressLine1: addressSeed.addressLine1,
          zipCode: addressSeed.zipCode,
        },
      });

      if (existingAddress) {
        continue;
      }

      await addressFactory.setMeta(addressSeed).save();
    }
  }
}
