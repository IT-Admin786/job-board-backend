import { UuidField } from '@/shared/decorators';

export class CreateJobScreeningQuestionTypeOptionDto {
  @UuidField({
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  jobScreeningQuestionTypeId: string;

  @UuidField({
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  jobScreeningQuestionOptionId: string;
}
