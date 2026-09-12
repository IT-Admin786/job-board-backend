import { BooleanField, NameField, StringField } from '@/shared/decorators';

export class CreateJobBenefitTemplateDto {
  @NameField({
    description: 'Name of the job benefit template',
    example: 'Health Insurance',
  })
  name: string;

  @StringField({
    description: 'Content of the job benefit template',
    example: 'Health, dental and vision insurance covered at 100%.',
  })
  content: string;

  @BooleanField({
    description: 'Deactivated status of the job benefit template',
    example: false,
  })
  deactivated: boolean;
}
