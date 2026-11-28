import type { DataSource } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { JOB_PROFILE_SCREENING_QUESTIONS } from '@/database/data/job-profile-screening-questions.data';
import { JobProfileScreeningQuestionIdealAnswerEntity } from '@/job/job-profile-screening-question-ideal-answers/entity';
import { JobProfileScreeningQuestionEntity } from '@/job/job-profile-screening-questions/entity';
import { JobProfileEntity } from '@/job/job-profiles/entity';

/**
 * Adds the ideal answers of the seeded job profile screening questions.
 * Re-runnable: answers are matched by profile screening question + answer.
 */
export class JobProfileScreeningQuestionIdealAnswerSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const profileRepository = dataSource.getRepository(JobProfileEntity);
    const questionRepository = dataSource.getRepository(
      JobProfileScreeningQuestionEntity,
    );
    const idealAnswerRepository = dataSource.getRepository(
      JobProfileScreeningQuestionIdealAnswerEntity,
    );

    for (const profileSeed of JOB_PROFILE_SCREENING_QUESTIONS) {
      const profile = await profileRepository.findOne({
        where: { name: profileSeed.profile },
      });

      if (!profile) {
        throw new Error(
          `Screening questions seed lists a job profile that does not exist: "${profileSeed.profile}"`,
        );
      }

      for (const questionSeed of profileSeed.questions) {
        const question = await questionRepository.findOne({
          where: {
            jobProfileId: profile.jobProfileId,
            screeningQuestionId: questionSeed.screeningQuestionId,
          },
        });

        // Created by JobProfileScreeningQuestionSeeder, so a missing one
        // means that seeder did not run first.
        if (!question) {
          throw new Error(
            `Screening question "${questionSeed.screeningQuestionId}" of "${profile.name}" does not exist - run JobProfileScreeningQuestionSeeder first`,
          );
        }

        const { jobProfileScreeningQuestionId } = question;

        for (const idealAnswer of questionSeed.idealAnswers ?? []) {
          const existing = await idealAnswerRepository.findOne({
            where: { jobProfileScreeningQuestionId, idealAnswer },
          });

          if (existing) {
            continue;
          }

          await idealAnswerRepository.save(
            idealAnswerRepository.create({
              jobProfileScreeningQuestionId,
              idealAnswer,
            }),
          );
        }
      }
    }
  }
}
