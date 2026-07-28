import { ApiProperty } from '@nestjs/swagger';

import { BaseResponseDto } from '@/shared/dto';

export class CityResponseDto extends BaseResponseDto {
  @ApiProperty({ example: 1 })
  cityId: number;

  @ApiProperty({ example: 'Navi Mumbai' })
  name: string;

  @ApiProperty({ example: 1 })
  stateId: number;

  @ApiProperty({ example: 'PL' })
  code: string | null;

  @ApiProperty({ example: null })
  deactivatedAt: Date | null;
}
