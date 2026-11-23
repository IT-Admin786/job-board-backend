import { ApiProperty, OmitType } from '@nestjs/swagger';
import { IsArray, ValidateNested } from 'class-validator';

import { JsonNested, UuidField } from '@/shared/decorators';
import { CreateJobApplicationQuestionAnswerDto } from './create-job-application-question-answer.dto';

export class CreateJobApplicationQuestionAnswerItemDto extends OmitType(
  CreateJobApplicationQuestionAnswerDto,
  ['jobApplicationId'] as const,
) {}

export class CreateManyJobApplicationQuestionAnswersDto {
  @UuidField({
    description: 'Id of the job application the answers belong to',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  jobApplicationId: string;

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
