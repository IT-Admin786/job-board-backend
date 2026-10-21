import { ApiProperty } from '@nestjs/swagger';

import { BaseAddressResponseDto } from '@/shared/dto';

export class ContactAddressResponseDto extends BaseAddressResponseDto {
  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  contactAddressId: string;

  @ApiProperty({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  contactId: string;
}
