import type { DataSource } from 'typeorm';
import type { Seeder, SeederFactoryManager } from 'typeorm-extension';

import { JOB_CATEGORIES } from '@/database/data/job-categories.data';
import { buildPlaceholderImageUrl } from '@/database/utils/seed-helpers';
import { JobCategoryEntity } from '@/job/job-categories/entity';

/**
 * Creates one job category per curated category name, each with a
 * placeholder cover image.
 * Re-runnable: skips categories that already exist by name.
 */
export class JobCategorySeeder implements Seeder {
  async run(dataSource: DataSource, factoryManager: SeederFactoryManager) {
    const jobCategoryRepository = dataSource.getRepository(JobCategoryEntity);
    const jobCategoryFactory = factoryManager.get(JobCategoryEntity);

    for (const name of JOB_CATEGORIES) {
      const existingCategory = await jobCategoryRepository.findOne({
        where: { name },
      });

      if (existingCategory) {
        continue;
      }

      await jobCategoryFactory
        .setMeta({
          name,
          imageUrl: buildPlaceholderImageUrl(`job-category-${name}`, 640, 360),
        })
        .save();
    }
  }
}
