import { ApiProperty } from '@nestjs/swagger';

import { BaseResponseDto } from '@/shared/dto';

export class CertificationAreaResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  certificationAreaId: string;

  @ApiProperty({ example: 'Special Education' })
  name: string;
}
