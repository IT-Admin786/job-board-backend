import type { DataSource } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import {
  JOB_BENEFIT_TEMPLATES,
  JOB_PROFILES,
} from '@/database/data/job-profiles.data';
import { daysFromNow } from '@/database/utils/seed-helpers';
import { escapeHtml, toListHtml } from '@/database/utils/seed-html';
import { JobBenefitTemplateEntity } from '@/job/job-benefit-templates/entity';
import { JobCategoryEntity } from '@/job/job-categories/entity';
import { JobProfileEntity } from '@/job/job-profiles/entity';

/**
 * Creates job profiles (each under its job category) and the job benefit
 * templates. Deactivated seeds get a deactivatedAt date. Profile templates
 * are created by the JobProfileTemplateSeeder. Re-runnable: rows are matched
 * by name.
 */
export class JobProfileSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const profileRepository = dataSource.getRepository(JobProfileEntity);
    const categoryRepository = dataSource.getRepository(JobCategoryEntity);
    const benefitTemplateRepository = dataSource.getRepository(
      JobBenefitTemplateEntity,
    );

    for (const profileSeed of JOB_PROFILES) {
      const existing = await profileRepository.findOne({
        where: { name: profileSeed.name },
      });

      if (existing) {
        continue;
      }

      const category = await categoryRepository.findOne({
        where: { name: profileSeed.jobCategory },
      });

      if (!category) {
        console.log(
          `[WARN] Missing job category "${profileSeed.jobCategory}", skipping job profile "${profileSeed.name}"`,
        );
        continue;
      }

      const deactivatedAt = profileSeed.deactivated ? daysFromNow(-45) : null;

      await profileRepository.save(
        profileRepository.create({
          name: profileSeed.name,
          jobCategoryId: category.jobCategoryId,
          deactivatedAt,
        }),
      );
    }

    for (const benefitSeed of JOB_BENEFIT_TEMPLATES) {
      const existing = await benefitTemplateRepository.findOne({
        where: { name: benefitSeed.name },
      });

      if (existing) {
        continue;
      }

      await benefitTemplateRepository.save(
        benefitTemplateRepository.create({
          name: benefitSeed.name,
          description: benefitSeed.description,
          content: toListHtml(benefitSeed.items.map(escapeHtml)),
          deactivatedAt: benefitSeed.deactivated ? daysFromNow(-120) : null,
        }),
      );
    }
  }
}
