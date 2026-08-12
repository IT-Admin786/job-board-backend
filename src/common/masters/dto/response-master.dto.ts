import { ApiProperty } from '@nestjs/swagger';

import { BaseResponseDto } from '@/shared/dto';

export class MasterResponseDto extends BaseResponseDto {
  @ApiProperty({
    example: '5f8e7d6c-1234-4567-89ab-cdef01234567',
  })
  masterId: string;

  @ApiProperty({
    example: 'View Jobs',
  })
  name: string;

  @ApiProperty({
    example: 'Permission master for viewing jobs',
  })
  description: string | null;

  @ApiProperty({
    example: null,
  })
  deactivatedAt: Date | null;
}
