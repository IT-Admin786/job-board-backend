import { BooleanField, StringField, UuidField } from '@/shared/decorators';

export class CreateJobScreeningQuestionTypeOptionDto {
  @UuidField({
    description: 'Id of the job screening question type',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  jobScreeningQuestionTypeId: string;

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

  @BooleanField({
    description: 'Deactivated status of the job screening question type option',
    example: false,
    optional: true,
  })
  deactivated?: boolean;
}
