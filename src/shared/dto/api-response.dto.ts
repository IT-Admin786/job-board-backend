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

  @ApiProperty({ example: '2025-02-02T00:00:00.000Z' })
  updatedAt: Date | null;
}

export class BaseAddressResponseDto extends BaseResponseDto {
  @ApiProperty({ example: 'Permanent address' })
  label: string;

  @ApiProperty({ example: 'Navi Mumbai' })
  addressLine1: string | null;

  @ApiPropertyOptional({ example: 'Sector 20' })
  addressLine2: string | null;

  @ApiProperty({ example: 'India' })
  country: string;

  @ApiProperty({ example: 'Maharashtra' })
  state: string;

  @ApiProperty({ example: 'Navi Mumbai' })
  city: string;

  @ApiProperty({ example: '401504' })
  zipCode: string;

  @ApiPropertyOptional({})
  location: PointType | null;
}
