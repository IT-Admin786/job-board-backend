import { ApiProperty, OmitType } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, ValidateNested } from 'class-validator';

import { JsonNested, UuidArrayField, UuidField } from '@/shared/decorators';
import { CreateJobScreeningQuestionDto } from './create-job-screening-question.dto';

export class CreateJobScreeningQuestionItemDto extends OmitType(
  CreateJobScreeningQuestionDto,
  ['jobId'] as const,
) {}

export class CreateManyJobScreeningQuestionsDto {
  @UuidField({
    description: 'Id of the job the questions belong to',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  jobId: string;

  @ApiProperty({ type: [CreateJobScreeningQuestionItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @JsonNested(() => CreateJobScreeningQuestionItemDto)
  questions: CreateJobScreeningQuestionItemDto[];
}

export class DeleteManyJobScreeningQuestionsDto {
  @UuidArrayField({
    description: 'Ids of the screening questions to delete',
    example: ['123e4567-e89b-12d3-a456-426614174000'],
  })
  @ArrayMinSize(1)
  jobScreeningQuestionIds: string[];
}
