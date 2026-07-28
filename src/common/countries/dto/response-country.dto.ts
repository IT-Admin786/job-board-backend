import { ApiProperty } from '@nestjs/swagger';

import { BaseResponseDto } from '@/shared/dto';

export class CountryResponseDto extends BaseResponseDto {
  @ApiProperty({
    example: 1,
  })
  countryId: number;

  @ApiProperty({
    example: 'India',
  })
  name: string;

  @ApiProperty({
    example: 'IN',
  })
  iso2Code: string | null;

  @ApiProperty({
    example: 'IND',
  })
  iso3Code: string | null;

  @ApiProperty({
    example: '+91',
  })
  phoneCode: string;

  @ApiProperty({
    example: 'INR',
  })
  currencyCode: string;

  @ApiProperty({
    example: 'IST',
  })
  timezone: string | null;

  @ApiProperty({
    example: null,
  })
  deactivatedAt: Date | null;
}
