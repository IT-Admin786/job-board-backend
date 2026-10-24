import { StringField } from '@/shared/decorators';

export class CreateJobScreeningQuestionOptionDto {
  @StringField({
    example: 'yes',
  })
  value: string;

  @StringField({
    example: 'Yes',
  })
  label: string;
}
