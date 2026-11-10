import type { DataSource } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { SystemConfigEntity } from '@/common/system-configs/entity';
import { SYSTEM_CONFIGS } from '@/database/data/system-configs.data';

/**
 * Creates the system configs in system-configs.data.ts as system-defined
 * configs.
 * Re-runnable: skips a key that already exists in any state (active,
 * deactivated or soft-deleted), so an admin-managed value is never
 * overwritten.
 */
export class SystemConfigSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const repository = dataSource.getRepository(SystemConfigEntity);

    for (const seed of SYSTEM_CONFIGS) {
      const existing = await repository.exists({
        where: { configKey: seed.configKey },
        withDeleted: true,
      });

      if (existing) {
        continue;
      }

      await repository.save(
        repository.create({ ...seed, isSystemDefined: true }),
      );
    }
  }
}
