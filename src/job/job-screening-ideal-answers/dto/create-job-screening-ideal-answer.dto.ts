import { StringField, UuidField } from '@/shared/decorators';

export class CreateJobScreeningIdealAnswerDto {
  @UuidField({
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  jobScreeningQuestionId: string;

  @StringField({
    example: '5',
  })
  idealAnswer: string;
}
