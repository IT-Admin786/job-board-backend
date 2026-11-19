import { IsEnum } from 'class-validator';

import { StringField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { ContactDocumentTypeEnum } from '@/shared/types';

// search (inherited) matches the file name.
export class FindContactDocumentDto extends BaseFilterRequestDto {
  @StringField({
    description: 'document type; defaults to all',
    optional: true,
    example: ContactDocumentTypeEnum.RESUME,
    enum: ContactDocumentTypeEnum,
  })
  @IsEnum(ContactDocumentTypeEnum)
  type?: ContactDocumentTypeEnum;
}
