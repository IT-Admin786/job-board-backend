import { StringField, UuidField } from '@/shared/decorators';

export class CreateJobScreeningQuestionOptionDto {
  @UuidField({
    description: 'Id of the job screening question the option belongs to',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  jobScreeningQuestionId: string;

  @StringField({
    description: 'Value of job screening question option',
    example: 'yes',
  })
  value: string;

  @StringField({
    description: 'Label of job screening question option',
    example: 'Yes',
  })
  label: string;
}
