import { PickType } from '@nestjs/swagger';

import { CreateJobProfileScreeningQuestionIdealAnswerDto } from './create-job-profile-screening-question-ideal-answer.dto';

// The answer text is the only editable field, so it is required. An answer
// stays on the question it was created for; add a new one instead.
export class UpdateJobProfileScreeningQuestionIdealAnswerDto extends PickType(
  CreateJobProfileScreeningQuestionIdealAnswerDto,
  ['idealAnswer'] as const,
) {}
