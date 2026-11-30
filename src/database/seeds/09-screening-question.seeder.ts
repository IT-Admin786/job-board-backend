import type { DataSource } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import {
  SCREENING_QUESTION_CATEGORIES,
  SCREENING_QUESTIONS,
} from '@/database/data/job-screening.data';
import { daysFromNow } from '@/database/utils/seed-helpers';
import { ScreeningQuestionCategoryEntity } from '@/job/screening-question-categories/entity';
import { ScreeningQuestionOptionEntity } from '@/job/screening-question-options/entity';
import { ScreeningQuestionsEntity } from '@/job/screening-questions/entity';
import { OPTION_INPUT_TYPES } from '@/job/screening-questions/types';
import { hashScreeningQuestion } from '@/shared/utils';

/**
 * Creates the screening question categories, the reusable screening question
 * types (each under its category) and the default options of the radio /
 * checkbox ones.
 * Re-runnable: categories are matched by name, types by question hash, options
 * by type + value. An existing type with no category gets the seeded one; a
 * category already set (e.g. by an admin) is kept.
 */
export class ScreeningQuestionSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const categoryRepository = dataSource.getRepository(
      ScreeningQuestionCategoryEntity,
    );
    const typeRepository = dataSource.getRepository(ScreeningQuestionsEntity);
    const optionRepository = dataSource.getRepository(
      ScreeningQuestionOptionEntity,
    );

    const categoryIds = new Map<string, string>();

    for (const categorySeed of SCREENING_QUESTION_CATEGORIES) {
      const category =
        (await categoryRepository.findOne({
          where: { name: categorySeed.name },
        })) ??
        (await categoryRepository.save(
          categoryRepository.create({
            name: categorySeed.name,
            deactivatedAt: categorySeed.deactivated ? daysFromNow(-90) : null,
          }),
        ));

      categoryIds.set(category.name, category.screeningQuestionCategoryId);
    }

    for (const typeSeed of SCREENING_QUESTIONS) {
      const screeningQuestionCategoryId = categoryIds.get(typeSeed.category);

      // A typo in the seed data.
      if (!screeningQuestionCategoryId) {
        throw new Error(
          `Screening question "${typeSeed.name}" lists a category that is not seeded: "${typeSeed.category}"`,
        );
      }

      const questionHash = hashScreeningQuestion(typeSeed.questionTemplate);
      const existingType = await typeRepository.findOne({
        where: { questionHash },
      });

      if (existingType && !existingType.screeningQuestionCategoryId) {
        existingType.screeningQuestionCategoryId = screeningQuestionCategoryId;
        await typeRepository.save(existingType);
      }

      const type =
        existingType ??
        (await typeRepository.save(
          typeRepository.create({
            screeningQuestionCategoryId,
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
