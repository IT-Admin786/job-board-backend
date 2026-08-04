import { ApiProperty } from '@nestjs/swagger';

import { BaseResponseDto } from '@/shared/dto';

export class StateResponseDto extends BaseResponseDto {
  @ApiProperty({ example: 1 })
  stateId: number;

  @ApiProperty({ example: 'Maharashtra' })
  name: string;

  @ApiProperty({ example: 'MH' })
  code: string | null;

  @ApiProperty({ example: 1 })
  countryId: number;

  @ApiProperty({ example: null })
  deactivatedAt: Date | null;
}
