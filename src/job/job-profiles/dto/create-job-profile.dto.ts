import { BooleanField, NameField, UuidField } from '@/shared/decorators';

export class CreateJobProfileDto {
  @NameField({
    description: 'Name of the job profile',
    example: 'Software Engineer',
  })
  name: string;

  @UuidField({
    description: 'Job category the profile belongs to',
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
  })
  jobCategoryId: string;

  @BooleanField({
    description: 'Deactivated status of the job profile',
    example: false,
  })
  deactivated: boolean;
}
