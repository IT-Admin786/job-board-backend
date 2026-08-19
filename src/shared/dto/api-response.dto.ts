import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PointType } from '@/shared/types';

export class ApiResponseDto<T = undefined> {
  @ApiProperty({
    example: true,
  })
  success: boolean;

  @ApiProperty({
    example: 'Success message',
  })
  message: string;

  data?: T;
}

export class ApiPaginationResponseDto<T> {
  @ApiProperty({
    example: true,
  })
  success: boolean;

  @ApiProperty({
    example: 'Success message',
  })
  message: string;

  data: T[];

  @ApiProperty({
    example: 10,
  })
  total: number;
}

export class BaseResponseDto {
  @ApiProperty({})
  createdAt: Date;

  @ApiProperty({})
  updatedAt: Date;
}

export class BaseAddressResponseDto extends BaseResponseDto {
  @ApiProperty({ example: 'Permanent address' })
  label: string;

  @ApiProperty({ example: 'Navi Mumbai' })
  addressLine1: string;

  @ApiPropertyOptional({ example: 'Sector 20' })
  addressLine2: string | null;

  @ApiProperty({ example: 1 })
  countryId: number;

  @ApiProperty({ example: 1 })
  stateId: number;

  @ApiProperty({ example: 1 })
  cityId: number;

  @ApiProperty({ example: '401504' })
  zipCode: string;

  @ApiPropertyOptional({})
  location: PointType | null;
}
