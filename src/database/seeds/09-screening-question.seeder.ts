import type { DataSource } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { SCREENING_QUESTIONS } from '@/database/data/job-screening.data';
import { daysFromNow } from '@/database/utils/seed-helpers';
import { ScreeningQuestionTypeOptionEntity } from '@/job/screening-question-type-options/entity';
import { ScreeningQuestionsEntity } from '@/job/screening-questions/entity';

/**
 * Creates the reusable screening question types and the default options of
 * the radio / checkbox ones.
 * Re-runnable: types are matched by name, options by type + value.
 */
export class ScreeningQuestionSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const typeRepository = dataSource.getRepository(ScreeningQuestionsEntity);
    const optionRepository = dataSource.getRepository(
      ScreeningQuestionTypeOptionEntity,
    );

    for (const typeSeed of SCREENING_QUESTIONS) {
      const type =
        (await typeRepository.findOne({ where: { label: typeSeed.name } })) ??
        (await typeRepository.save(
          typeRepository.create({
            label: typeSeed.name,
            question: typeSeed.questionTemplate,
            inputType: typeSeed.inputType,
            deactivatedAt: typeSeed.deactivated ? daysFromNow(-60) : null,
          }),
        ));

      for (const optionSeed of typeSeed.options ?? []) {
        const existing = await optionRepository.findOne({
          where: {
            screeningQuestionId: type.screeningQuestionId,
            value: optionSeed.value,
          },
        });

        if (existing) {
          continue;
        }

        await optionRepository.save(
          optionRepository.create({
            screeningQuestionId: type.screeningQuestionId,
            value: optionSeed.value,
            label: optionSeed.label,
          }),
        );
      }
    }
  }
}
