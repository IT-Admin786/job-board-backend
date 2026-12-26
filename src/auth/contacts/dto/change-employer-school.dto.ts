import { UuidField } from '@/shared/decorators';

export class ChangeEmployerSchoolDto {
  @UuidField({
    description: 'Verified school to associate with the employer',
  })
  schoolId: string;
}
