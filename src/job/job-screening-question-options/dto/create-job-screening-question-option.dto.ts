import { BooleanField, StringField } from '@/shared/decorators';

export class CreateJobScreeningQuestionOptionDto {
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
    description: 'Deactivated status of the job screening question option',
    example: false,
    optional: true,
  })
  deactivated?: boolean;
}
