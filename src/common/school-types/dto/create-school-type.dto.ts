import { NameField } from '@/shared/decorators';

export class CreateSchoolTypeDto {
  @NameField({
    description: 'School type name',
    example: 'Special Education',
  })
  name: string;
}
