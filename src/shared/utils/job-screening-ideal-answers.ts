import { BadRequestException } from '@nestjs/common';

import { JobScreeningQuestionInputType } from '@/job/job-screening-question-types/types/common';
import { dateStringSchema, numberStringSchema } from '@/shared/schemas';

export function validateIdealAnswer(
  questionInputType: JobScreeningQuestionInputType,
  input: string,
) {
  let error: string | null = null;

  switch (questionInputType) {
    case JobScreeningQuestionInputType.BOOLEAN: {
      if (!['true', 'false'].includes(input)) {
        error = "Please provide a 'true' or 'false' boolean input";
      }
      break;
    }
    case JobScreeningQuestionInputType.NUMERIC: {
      const { success } = numberStringSchema.safeParse(input);
      if (!success) {
        error = 'Please provide a valid number';
      }
      break;
    }
    case JobScreeningQuestionInputType.DATE: {
      const { success } = dateStringSchema.safeParse(input);
      if (!success) {
        error = 'Please provide a valid date';
      }
      break;
    }
  }

  if (error) {
    throw new BadRequestException(error);
  }
}
