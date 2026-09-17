import { OmitType } from '@nestjs/swagger';

import { StringField } from '@/shared/decorators';
import { BasePaginationRequestDto } from '@/shared/dto';

export class LocationAutocompleteDto extends OmitType(
  BasePaginationRequestDto,
  ['page'],
) {
  @StringField({
    description: 'search string',
    example: 'new york',
  })
  declare search: string;
}
