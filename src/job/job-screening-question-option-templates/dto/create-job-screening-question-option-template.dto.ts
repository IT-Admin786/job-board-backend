import { StringField, UuidField } from '@/shared/decorators';

export class CreateJobScreeningQuestionOptionTemplateDto {
  @UuidField({
    description:
      'Id of the job screening question template the option belongs to',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  jobScreeningQuestionTemplateId: string;

  @StringField({
    description: 'Value of job screening question option template',
    example: 'yes',
  })
  value: string;

  @StringField({
    description: 'Label of job screening question option template',
    example: 'Yes',
  })
  label: string;
}
