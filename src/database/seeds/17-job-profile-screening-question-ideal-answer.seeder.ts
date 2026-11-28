import type { DataSource } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { JOB_PROFILE_SCREENING_QUESTIONS } from '@/database/data/job-profile-screening-questions.data';
import { JobProfileScreeningQuestionIdealAnswerEntity } from '@/job/job-profile-screening-question-ideal-answers/entity';
import { JobProfileScreeningQuestionEntity } from '@/job/job-profile-screening-questions/entity';
import { JobProfileEntity } from '@/job/job-profiles/entity';
import { ScreeningQuestionsEntity } from '@/job/screening-questions/entity';

/**
 * Adds the ideal answers of the seeded job profile screening questions.
 * Re-runnable: answers are matched by profile screening question + answer.
 */
export class JobProfileScreeningQuestionIdealAnswerSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const profileRepository = dataSource.getRepository(JobProfileEntity);
    const screeningQuestionRepository = dataSource.getRepository(
      ScreeningQuestionsEntity,
    );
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
        const screeningQuestion = await screeningQuestionRepository.findOne({
          where: { label: questionSeed.screeningQuestion },
        });

        // Both are created by earlier seeders, so a missing one means
        // ScreeningQuestionSeeder or JobProfileScreeningQuestionSeeder did
        // not run first.
        const question =
          screeningQuestion &&
          (await questionRepository.findOne({
            where: {
              jobProfileId: profile.jobProfileId,
              screeningQuestionId: screeningQuestion.screeningQuestionId,
            },
          }));

        if (!question) {
          throw new Error(
            `Screening question "${questionSeed.screeningQuestion}" of "${profile.name}" does not exist - run ScreeningQuestionSeeder and JobProfileScreeningQuestionSeeder first`,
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
