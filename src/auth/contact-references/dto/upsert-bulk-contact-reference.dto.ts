import { ApiProperty, OmitType } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, ValidateNested } from 'class-validator';

import { JsonNested, UuidField } from '@/shared/decorators';
import { CreateContactReferenceDto } from './create-contact-reference.dto';

export class UpsertContactReferenceItemDto extends OmitType(
  CreateContactReferenceDto,
  ['contactId'] as const,
) {
  @UuidField({
    description:
      'id of an existing reference to replace, omit it to create one',
    optional: true,
  })
  contactReferenceId?: string;
}

export class UpsertManyContactReferencesDto {
  @UuidField({ description: 'contact the references belong to' })
  contactId: string;

  @ApiProperty({ type: [UpsertContactReferenceItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @JsonNested(() => UpsertContactReferenceItemDto)
  references: UpsertContactReferenceItemDto[];
}
