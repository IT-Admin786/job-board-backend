import { ApiProperty, OmitType } from '@nestjs/swagger';
import { IsArray, ValidateNested } from 'class-validator';

import { JsonNested } from '@/shared/decorators';
import { CreateJobApplicationQuestionAnswerDto } from './create-job-application-question-answer.dto';

export class CreateJobApplicationQuestionAnswerItemDto extends OmitType(
  CreateJobApplicationQuestionAnswerDto,
  ['jobApplicationId'] as const,
) {}

export class CreateManyJobApplicationQuestionAnswersDto {
  @ApiProperty({
    type: [CreateJobApplicationQuestionAnswerItemDto],
    description:
      'Answers to save. Send one answer per checked option. Saving them submits the application, so send an empty list when every optional question is skipped',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @JsonNested(() => CreateJobApplicationQuestionAnswerItemDto)
  answers: CreateJobApplicationQuestionAnswerItemDto[];
}
