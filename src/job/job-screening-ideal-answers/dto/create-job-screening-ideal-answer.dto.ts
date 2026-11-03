import { StringField, UuidField } from '@/shared/decorators';

export class CreateJobScreeningIdealAnswerDto {
  @UuidField({
    description: 'Id of the job screening question the answer belongs to',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  jobScreeningQuestionId: string;

  @StringField({
    description: 'Answer the employer expects from the applicant',
    example: '5',
  })
  idealAnswer: string;
}
