import { ApiProperty, OmitType } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, ValidateNested } from 'class-validator';

import { JsonNested, UuidField } from '@/shared/decorators';
import { CreateContactAddressDto } from './create-contact-address.dto';

export class UpsertContactAddressItemDto extends OmitType(
  CreateContactAddressDto,
  ['contactId'] as const,
) {
  @UuidField({
    description: 'id of an existing address to replace, omit it to create one',
    optional: true,
  })
  contactAddressId?: string;
}

export class UpsertManyContactAddressesDto {
  @UuidField({ description: 'contact the addresses belong to' })
  contactId: string;

  @ApiProperty({ type: [UpsertContactAddressItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @JsonNested(() => UpsertContactAddressItemDto)
  addresses: UpsertContactAddressItemDto[];
}
