import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// NOTE: Full path import to prevent a cyclic import. The decorators barrel
// loads swagger-response, which imports this file, so importing from
// '@/shared/decorators' here returns a half-loaded module.
import { StringField } from '@/shared/decorators/swagger/common';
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

export class BaseAddressWithoutLabelResponseDto extends BaseResponseDto {
  @StringField({ example: 'Navi Mumbai', nullable: true })
  addressLine1: string | null;

  @StringField({ example: 'Sector 20', nullable: true })
  addressLine2: string | null;

  @StringField({ example: 'India' })
  country: string;

  @StringField({ example: 'US' })
  countryCode: string;

  @StringField({ example: 'Maharashtra' })
  state: string;

  @StringField({ example: 'MH', nullable: true })
  stateCode: string | null;

  @StringField({ example: 'Navi Mumbai' })
  city: string;

  @StringField({ example: '401504' })
  zipCode: string;

  @ApiPropertyOptional({ nullable: true })
  location: PointType | null;
}

export class BaseAddressResponseDto extends BaseAddressWithoutLabelResponseDto {
  @StringField({ example: 'Permanent address' })
  label: string;
}
