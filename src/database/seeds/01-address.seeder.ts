import type { DataSource } from 'typeorm';
import type { Seeder, SeederFactoryManager } from 'typeorm-extension';

import { US_SCHOOL_DISTRICTS } from '@/database/data/us-school-districts.data';
import { AddressEntity } from '@/school/addresses/entity';

/**
 * Creates one address per curated US school district (school.addresses).
 * Re-runnable: skips districts whose address (matched by zip code) already exists.
 */
export class AddressSeeder implements Seeder {
  async run(dataSource: DataSource, factoryManager: SeederFactoryManager) {
    const addressRepository = dataSource.getRepository(AddressEntity);
    const addressFactory = factoryManager.get(AddressEntity);

    for (const districtSeed of US_SCHOOL_DISTRICTS) {
      const existingAddress = await addressRepository.findOne({
        where: { zipCode: districtSeed.zipCode },
      });

      if (existingAddress) {
        continue;
      }

      await addressFactory.setMeta(districtSeed).save();
    }
  }
}
