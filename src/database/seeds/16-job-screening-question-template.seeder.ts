import type { DataSource } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { JOB_PROFILE_SCREENING_QUESTIONS } from '@/database/data/job-screening-question-templates.data';
import { JobScreeningQuestionTemplateSeed } from '@/database/types/seed-data';
import { JobProfileEntity } from '@/job/job-profiles/entity';
import { JobScreeningQuestionOptionTemplateEntity } from '@/job/job-screening-question-option-templates/entity';
import { JobScreeningQuestionTemplateEntity } from '@/job/job-screening-question-templates/entity';
import { JobScreeningQuestionTypeEntity } from '@/job/job-screening-question-types/entity';
import { JobScreeningTemplateIdealAnswerEntity } from '@/job/job-screening-template-ideal-answers/entity';

/**
 * Creates the screening question templates of the seeded job profiles, with
 * their options and ideal answers. Runs after the job profile and screening
 * question type seeders.
 * Re-runnable: templates are matched by profile + question, options by
 * template + value, ideal answers by template + answer.
 */
export class JobScreeningQuestionTemplateSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const profileRepository = dataSource.getRepository(JobProfileEntity);

    for (const profileSeed of JOB_PROFILE_SCREENING_QUESTIONS) {
      const profile = await profileRepository.findOne({
        where: { name: profileSeed.profile },
      });

      if (!profile) {
        continue;
      }

      for (const templateSeed of profileSeed.templates) {
        await this.createTemplate(dataSource, profile, templateSeed);
      }
    }
  }

  private async createTemplate(
    dataSource: DataSource,
    profile: JobProfileEntity,
    templateSeed: JobScreeningQuestionTemplateSeed,
  ) {
    const templateRepository = dataSource.getRepository(
      JobScreeningQuestionTemplateEntity,
    );
    const optionRepository = dataSource.getRepository(
      JobScreeningQuestionOptionTemplateEntity,
    );
    const idealAnswerRepository = dataSource.getRepository(
      JobScreeningTemplateIdealAnswerEntity,
    );

    const type = templateSeed.type
      ? await dataSource
          .getRepository(JobScreeningQuestionTypeEntity)
          .findOne({ where: { name: templateSeed.type } })
      : null;

    const template =
      (await templateRepository.findOne({
        where: {
          jobProfileId: profile.jobProfileId,
          question: templateSeed.question,
        },
      })) ??
      (await templateRepository.save(
        templateRepository.create({
          jobProfileId: profile.jobProfileId,
          jobScreeningQuestionTypeId: type?.jobScreeningQuestionTypeId ?? null,
          question: templateSeed.question,
          questionInputType: templateSeed.inputType,
          dealBreaker: templateSeed.dealBreaker ?? false,
          isRequired: templateSeed.required ?? false,
        }),
      ));

    const { jobScreeningQuestionTemplateId } = template;

    for (const optionSeed of templateSeed.options ?? []) {
      const existing = await optionRepository.findOne({
        where: { jobScreeningQuestionTemplateId, value: optionSeed.value },
      });

      if (existing) {
        continue;
      }

      await optionRepository.save(
        optionRepository.create({
          jobScreeningQuestionTemplateId,
          value: optionSeed.value,
          label: optionSeed.label,
        }),
      );
    }

    for (const idealAnswer of templateSeed.idealAnswers ?? []) {
      const existing = await idealAnswerRepository.findOne({
        where: { jobScreeningQuestionTemplateId, idealAnswer },
      });

      if (existing) {
        continue;
      }

      await idealAnswerRepository.save(
        idealAnswerRepository.create({
          jobScreeningQuestionTemplateId,
          idealAnswer,
        }),
      );
    }
  }
}
