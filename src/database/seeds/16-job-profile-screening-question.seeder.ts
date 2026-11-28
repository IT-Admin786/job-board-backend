import type { DataSource, Repository } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { JOB_PROFILE_SCREENING_QUESTIONS } from '@/database/data/job-profile-screening-questions.data';
import { JobProfileScreeningQuestionSeed } from '@/database/types/seed-data';
import { daysFromNow } from '@/database/utils/seed-helpers';
import { JobProfileScreeningQuestionEntity } from '@/job/job-profile-screening-questions/entity';
import { JobProfileEntity } from '@/job/job-profiles/entity';

/**
 * Attaches the seeded screening questions to their job profiles.
 * Re-runnable: rows are matched by profile + screening question.
 */
export class JobProfileScreeningQuestionSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const profileRepository = dataSource.getRepository(JobProfileEntity);
    const questionRepository = dataSource.getRepository(
      JobProfileScreeningQuestionEntity,
    );

    for (const profileSeed of JOB_PROFILE_SCREENING_QUESTIONS) {
      const profile = await profileRepository.findOne({
        where: { name: profileSeed.profile },
      });

      // Created by JobProfileSeeder; a missing one is a typo in the seed data.
      if (!profile) {
        throw new Error(
          `Screening questions seed lists a job profile that does not exist: "${profileSeed.profile}"`,
        );
      }

      for (const questionSeed of profileSeed.questions) {
        await this.createQuestion(questionRepository, profile, questionSeed);
      }
    }
  }

  private async createQuestion(
    repository: Repository<JobProfileScreeningQuestionEntity>,
    profile: JobProfileEntity,
    questionSeed: JobProfileScreeningQuestionSeed,
  ) {
    const { jobProfileId } = profile;
    const { screeningQuestionId } = questionSeed;

    const existing = await repository.findOne({
      where: { jobProfileId, screeningQuestionId },
    });

    if (existing) {
      return;
    }

    await repository.save(
      repository.create({
        jobProfileId,
        screeningQuestionId,
        dealBreaker: questionSeed.dealBreaker ?? false,
        isRequired: questionSeed.isRequired ?? false,
        deactivatedAt: questionSeed.deactivated ? daysFromNow(-30) : null,
      }),
    );
  }
}
