import { BooleanField, StringField, UuidField } from '@/shared/decorators';

export class CreateJobApplicationQuestionAnswerDto {
  @UuidField({
    description: 'Id of the job application the answer belongs to',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  jobApplicationId: string;

  @UuidField({
    description: 'Id of the job screening question being answered',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  jobScreeningQuestionId: string;

  @StringField({
    description: 'Answer as shown to the applicant',
    example: '5 years',
  })
  answerLabel: string;

  @StringField({
    description: 'Stored value of the answer',
    example: '5',
  })
  answerValue: string;

  @BooleanField({
    description: 'Whether the answer matches the ideal answer',
    example: true,
    optional: true,
  })
  isIdeal?: boolean;
}
