import type { DataSource } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { JOB_SCREENING_QUESTION_TYPES } from '@/database/data/job-screening.data';
import { daysFromNow } from '@/database/utils/seed-helpers';
import { JobScreeningQuestionTypeOptionEntity } from '@/job/job-screening-question-type-options/entity';
import { JobScreeningQuestionTypeEntity } from '@/job/job-screening-question-types/entity';

/**
 * Creates the reusable screening question types and the default options of
 * the radio / checkbox ones.
 * Re-runnable: types are matched by name, options by type + value.
 */
export class JobScreeningQuestionTypeSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const typeRepository = dataSource.getRepository(
      JobScreeningQuestionTypeEntity,
    );
    const optionRepository = dataSource.getRepository(
      JobScreeningQuestionTypeOptionEntity,
    );

    for (const typeSeed of JOB_SCREENING_QUESTION_TYPES) {
      const type =
        (await typeRepository.findOne({ where: { name: typeSeed.name } })) ??
        (await typeRepository.save(
          typeRepository.create({
            name: typeSeed.name,
            questionTemplate: typeSeed.questionTemplate,
            inputType: typeSeed.inputType,
            deactivatedAt: typeSeed.deactivated ? daysFromNow(-60) : null,
          }),
        ));

      for (const optionSeed of typeSeed.options ?? []) {
        const existing = await optionRepository.findOne({
          where: {
            jobScreeningQuestionTypeId: type.jobScreeningQuestionTypeId,
            value: optionSeed.value,
          },
        });

        if (existing) {
          continue;
        }

        await optionRepository.save(
          optionRepository.create({
            jobScreeningQuestionTypeId: type.jobScreeningQuestionTypeId,
            value: optionSeed.value,
            label: optionSeed.label,
          }),
        );
      }
    }
  }
}
