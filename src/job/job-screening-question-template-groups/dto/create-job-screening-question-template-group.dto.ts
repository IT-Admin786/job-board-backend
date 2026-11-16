import { NameField, StringField, UuidField } from '@/shared/decorators';

export class CreateJobScreeningQuestionTemplateGroupDto {
  @UuidField({
    description: 'Id of the job profile the group belongs to',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  jobProfileId: string;

  @NameField({
    description: 'Name of the group, unique within the job profile',
    example: 'Weekend availability',
  })
  name: string;

  @StringField({
    description: 'Short description shown to the employer',
    example: 'Questions about working on weekends',
    optional: true,
  })
  description?: string;
}
