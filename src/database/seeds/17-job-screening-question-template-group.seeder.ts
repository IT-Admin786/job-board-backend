import type { DataSource } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { JOB_PROFILE_SCREENING_QUESTIONS } from '@/database/data/job-screening-question-templates.data';
import { JobProfileEntity } from '@/job/job-profiles/entity';
import { JobScreeningQuestionTemplateGroupEntity } from '@/job/job-screening-question-template-groups/entity';

/**
 * Creates the screening question template groups of the seeded job profiles.
 * Their templates are linked by JobScreeningQuestionTemplateGroupItemSeeder.
 * Re-runnable: groups are matched by profile + name.
 */
export class JobScreeningQuestionTemplateGroupSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const profileRepository = dataSource.getRepository(JobProfileEntity);
    const groupRepository = dataSource.getRepository(
      JobScreeningQuestionTemplateGroupEntity,
    );

    for (const profileSeed of JOB_PROFILE_SCREENING_QUESTIONS) {
      const profile = await profileRepository.findOne({
        where: { name: profileSeed.profile },
      });

      if (!profile) {
        continue;
      }

      for (const groupSeed of profileSeed.groups) {
        const existing = await groupRepository.findOne({
          where: { jobProfileId: profile.jobProfileId, name: groupSeed.name },
        });

        if (existing) {
          continue;
        }

        await groupRepository.save(
          groupRepository.create({
            jobProfileId: profile.jobProfileId,
            name: groupSeed.name,
            description: groupSeed.description ?? null,
          }),
        );
      }
    }
  }
}
