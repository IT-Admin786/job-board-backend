import { IsEnum, IsOptional } from 'class-validator';

import { StringField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { ContactDocumentFilterTypeEnum } from '@/shared/types';

// search (inherited) matches the file name.
export class FindContactDocumentDto extends BaseFilterRequestDto {
  // Shown as required in Swagger so its dropdown starts at ALL instead of an
  // empty "--" choice; still optional for clients (missing = ALL).
  @StringField({
    description: 'document type; ALL returns every type',
    example: ContactDocumentFilterTypeEnum.ALL,
    enum: ContactDocumentFilterTypeEnum,
    default: ContactDocumentFilterTypeEnum.ALL,
  })
  @IsOptional()
  @IsEnum(ContactDocumentFilterTypeEnum)
  type?: ContactDocumentFilterTypeEnum = ContactDocumentFilterTypeEnum.ALL;
}
