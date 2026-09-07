import { BooleanField, NameField } from '@/shared/decorators';

export class CreateJobCategoryDto {
  @NameField({
    description: 'Name of job category',
    example: 'Education',
  })
  name: string;

  @BooleanField({
    description: 'Deactivated status of the job category',
    example: false,
  })
  deactivated: boolean;
}
