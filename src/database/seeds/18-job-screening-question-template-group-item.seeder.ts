import type { DataSource } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { JOB_PROFILE_SCREENING_QUESTIONS } from '@/database/data/job-screening-question-templates.data';
import { JobScreeningQuestionTemplateGroupSeed } from '@/database/types/seed-data';
import { JobProfileEntity } from '@/job/job-profiles/entity';
import { JobScreeningQuestionTemplateGroupItemEntity } from '@/job/job-screening-question-template-group-items/entity';
import { JobScreeningQuestionTemplateGroupEntity } from '@/job/job-screening-question-template-groups/entity';
import { JobScreeningQuestionTemplateEntity } from '@/job/job-screening-question-templates/entity';

/**
 * Links the seeded screening question template groups to the templates of
 * their job profile. Runs after JobScreeningQuestionTemplateSeeder and
 * JobScreeningQuestionTemplateGroupSeeder.
 * Re-runnable: items are matched by group + template.
 */
export class JobScreeningQuestionTemplateGroupItemSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const profileRepository = dataSource.getRepository(JobProfileEntity);

    for (const profileSeed of JOB_PROFILE_SCREENING_QUESTIONS) {
      const profile = await profileRepository.findOne({
        where: { name: profileSeed.profile },
      });

      if (!profile) {
        continue;
      }

      for (const groupSeed of profileSeed.groups) {
        await this.createItems(dataSource, profile, groupSeed);
      }
    }
  }

  private async createItems(
    dataSource: DataSource,
    profile: JobProfileEntity,
    groupSeed: JobScreeningQuestionTemplateGroupSeed,
  ) {
    const groupRepository = dataSource.getRepository(
      JobScreeningQuestionTemplateGroupEntity,
    );
    const templateRepository = dataSource.getRepository(
      JobScreeningQuestionTemplateEntity,
    );
    const itemRepository = dataSource.getRepository(
      JobScreeningQuestionTemplateGroupItemEntity,
    );

    const group = await groupRepository.findOne({
      where: { jobProfileId: profile.jobProfileId, name: groupSeed.name },
    });

    // Created by JobScreeningQuestionTemplateGroupSeeder, so a missing group
    // means that seeder did not run first.
    if (!group) {
      throw new Error(
        `Seed group "${groupSeed.name}" of "${profile.name}" does not exist - run JobScreeningQuestionTemplateGroupSeeder first`,
      );
    }

    const { jobScreeningQuestionTemplateGroupId } = group;

    for (const question of groupSeed.questions) {
      const template = await templateRepository.findOne({
        where: { jobProfileId: profile.jobProfileId, question },
      });

      // A typo in the seed data would otherwise leave the group short.
      if (!template) {
        throw new Error(
          `Seed group "${groupSeed.name}" of "${profile.name}" lists a question with no template: "${question}"`,
        );
      }

      const { jobScreeningQuestionTemplateId } = template;

      const existing = await itemRepository.findOne({
        where: {
          jobScreeningQuestionTemplateGroupId,
          jobScreeningQuestionTemplateId,
        },
      });

      if (existing) {
        continue;
      }

      await itemRepository.save(
        itemRepository.create({
          jobScreeningQuestionTemplateGroupId,
          jobScreeningQuestionTemplateId,
        }),
      );
    }
  }
}
