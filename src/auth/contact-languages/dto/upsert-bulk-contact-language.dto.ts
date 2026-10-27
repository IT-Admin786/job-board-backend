import { ApiProperty, OmitType } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, ValidateNested } from 'class-validator';

import { JsonNested, UuidField } from '@/shared/decorators';
import { CreateContactLanguageDto } from './create-contact-language.dto';

export class UpsertContactLanguageItemDto extends OmitType(
  CreateContactLanguageDto,
  ['contactId'] as const,
) {
  @UuidField({
    description: 'id of an existing language to replace, omit it to create one',
    optional: true,
  })
  contactLanguageId?: string;
}

export class UpsertManyContactLanguagesDto {
  @UuidField({ description: 'contact the languages belong to' })
  contactId: string;

  @ApiProperty({ type: [UpsertContactLanguageItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @JsonNested(() => UpsertContactLanguageItemDto)
  languages: UpsertContactLanguageItemDto[];
}
