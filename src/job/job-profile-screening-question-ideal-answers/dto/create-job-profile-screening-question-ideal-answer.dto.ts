import { StringField, UuidField } from '@/shared/decorators';

export class CreateJobProfileScreeningQuestionIdealAnswerDto {
  @UuidField({
    description:
      'Id of the job profile screening question the answer belongs to',
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
  })
  jobProfileScreeningQuestionId: string;

  @StringField({
    description: 'Answer the employer expects from the applicant',
    example: '5',
  })
  idealAnswer: string;
}
