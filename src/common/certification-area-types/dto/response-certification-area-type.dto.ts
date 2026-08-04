import { ApiProperty } from '@nestjs/swagger';

export class CertificationAreaTypeResponseDto {
  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  certificationAreaTypeId: string;

  @ApiProperty({ example: 'Special Education' })
  name: string;
}
