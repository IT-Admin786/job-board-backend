import type { DataSource } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { SCREENING_QUESTIONS } from '@/database/data/job-screening.data';
import { daysFromNow } from '@/database/utils/seed-helpers';
import { ScreeningQuestionOptionEntity } from '@/job/screening-question-options/entity';
import { ScreeningQuestionsEntity } from '@/job/screening-questions/entity';
import { OPTION_INPUT_TYPES } from '@/job/screening-questions/types';
import { hashScreeningQuestion } from '@/shared/utils';

/**
 * Creates the reusable screening question types and the default options of
 * the radio / checkbox ones.
 * Re-runnable: types are matched by question hash, options by type + value.
 */
export class ScreeningQuestionSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const typeRepository = dataSource.getRepository(ScreeningQuestionsEntity);
    const optionRepository = dataSource.getRepository(
      ScreeningQuestionOptionEntity,
    );

    for (const typeSeed of SCREENING_QUESTIONS) {
      const questionHash = hashScreeningQuestion(typeSeed.questionTemplate);
      const type =
        (await typeRepository.findOne({ where: { questionHash } })) ??
        (await typeRepository.save(
          typeRepository.create({
            label: typeSeed.name,
            question: typeSeed.questionTemplate,
            questionHash,
            inputType: typeSeed.inputType,
            deactivatedAt: typeSeed.deactivated ? daysFromNow(-60) : null,
          }),
        ));

      // An existing question with the same text keeps its own input type, which
      // may not take options.
      if (
        typeSeed.options?.length &&
        !OPTION_INPUT_TYPES.includes(type.inputType)
      ) {
        console.log(
          `[WARN] Screening question "${type.label}" is ${type.inputType}, skipping its options`,
        );
        continue;
      }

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
