import { IsEnum } from 'class-validator';

import { StringField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { ContactDocumentFilterTypeEnum } from '@/shared/types';

// search (inherited) matches the file name.
export class FindContactDocumentDto extends BaseFilterRequestDto {
  @StringField({
    description: 'document type; ALL (default) returns every type',
    optional: true,
    example: ContactDocumentFilterTypeEnum.ALL,
    enum: ContactDocumentFilterTypeEnum,
    default: ContactDocumentFilterTypeEnum.ALL,
  })
  @IsEnum(ContactDocumentFilterTypeEnum)
  type?: ContactDocumentFilterTypeEnum = ContactDocumentFilterTypeEnum.ALL;
}
