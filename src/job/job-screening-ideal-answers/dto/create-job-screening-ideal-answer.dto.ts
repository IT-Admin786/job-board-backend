import { NumberField, StringField, UuidField } from '@/shared/decorators';

export class CreateJobScreeningIdealAnswerDto {
  @UuidField({
    description: 'Id of the job screening question the answer belongs to',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  jobScreeningQuestionId: string;

  @StringField({
    description:
      'Answer the employer expects from the applicant. Optional for numeric questions that use minValue/maxValue',
    example: 'yes',
    optional: true,
  })
  idealAnswer?: string;

  @NumberField({
    description:
      'Lowest accepted answer. Only for numeric questions; leave out for no lower limit',
    example: 2,
    optional: true,
  })
  minValue?: number;

  @NumberField({
    description:
      'Highest accepted answer. Only for numeric questions; leave out for no upper limit',
    example: 10,
    optional: true,
  })
  maxValue?: number;
}
