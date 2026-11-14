import type { DataSource } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { JOB_PROFILE_SCREENING_QUESTIONS } from '@/database/data/job-screening-question-templates.data';
import { JobScreeningQuestionTemplateGroupSeed } from '@/database/types/seed-data';
import { JobProfileEntity } from '@/job/job-profiles/entity';
import { JobScreeningQuestionTemplateGroupItemEntity } from '@/job/job-screening-question-template-group-items/entity';
import { JobScreeningQuestionTemplateGroupEntity } from '@/job/job-screening-question-template-groups/entity';
import { JobScreeningQuestionTemplateEntity } from '@/job/job-screening-question-templates/entity';

/**
 * Creates the screening question template groups of the seeded job profiles
 * and links them to the profile's templates. Runs after
 * JobScreeningQuestionTemplateSeeder.
 * Re-runnable: groups are matched by profile + name, links by group +
 * template.
 */
export class JobScreeningQuestionTemplateGroupSeeder implements Seeder {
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
        await this.createGroup(dataSource, profile, groupSeed);
      }
    }
  }

  private async createGroup(
    dataSource: DataSource,
    profile: JobProfileEntity,
    groupSeed: JobScreeningQuestionTemplateGroupSeed,
  ) {
    const groupRepository = dataSource.getRepository(
      JobScreeningQuestionTemplateGroupEntity,
    );
    const itemRepository = dataSource.getRepository(
      JobScreeningQuestionTemplateGroupItemEntity,
    );
    const templateRepository = dataSource.getRepository(
      JobScreeningQuestionTemplateEntity,
    );

    const group =
      (await groupRepository.findOne({
        where: { jobProfileId: profile.jobProfileId, name: groupSeed.name },
      })) ??
      (await groupRepository.save(
        groupRepository.create({
          jobProfileId: profile.jobProfileId,
          name: groupSeed.name,
          description: groupSeed.description ?? null,
        }),
      ));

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
