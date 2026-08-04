import { NameField } from '@/shared/decorators';

export class CreateCertificationAreaTypeDto {
  @NameField({
    description: 'Certification area type name',
    example: 'Special Education',
  })
  name: string;
}
