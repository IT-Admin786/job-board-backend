import { NameField } from '@/shared/decorators';

export class CreateCertificationAreaDto {
  @NameField({
    description: 'Certification area name',
    example: 'Special Education',
  })
  name: string;
}
