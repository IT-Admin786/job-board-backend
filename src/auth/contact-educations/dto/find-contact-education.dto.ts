import { UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindContactEducationDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'only educations of this contact are returned',
    optional: true,
  })
  contactId?: string;
}
