import { ApiProperty } from '@nestjs/swagger';

import { BaseAddressWithoutLabelResponseDto } from '@/shared/dto';

export class AddressResponseDto extends BaseAddressWithoutLabelResponseDto {
  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  addressId: string;
}
