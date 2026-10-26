import { UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindContactCertificationDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'only certifications of this contact are returned',
    optional: true,
  })
  contactId?: string;
}
