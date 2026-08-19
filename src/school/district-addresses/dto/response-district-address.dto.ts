import { ApiProperty } from '@nestjs/swagger';

import { BaseAddressResponseDto } from '@/shared/dto';

export class DistrictAddressResponseDto extends BaseAddressResponseDto {
  @ApiProperty({})
  districtAddressId: string;

  @ApiProperty({})
  districtId: string;
}
