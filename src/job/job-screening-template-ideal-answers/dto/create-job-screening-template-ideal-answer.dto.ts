import { StringField, UuidField } from '@/shared/decorators';

export class CreateJobScreeningTemplateIdealAnswerDto {
  @UuidField({
    description:
      'Id of the job screening question template the answer belongs to',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  jobScreeningQuestionTemplateId: string;

  @StringField({
    description: 'Answer the employer expects from the applicant',
    example: '5',
  })
  idealAnswer: string;
}
