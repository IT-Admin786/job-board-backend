import { BooleanField, NameField } from '@/shared/decorators';

export class CreateJobProfileDto {
  @NameField({
    description: 'Name of the job profile',
    example: 'Software Engineer',
  })
  name: string;

  @BooleanField({
    description: 'Deactivated status of the job profile',
    example: false,
  })
  deactivated: boolean;
}
