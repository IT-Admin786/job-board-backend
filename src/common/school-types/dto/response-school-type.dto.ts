import { ApiProperty } from '@nestjs/swagger';

import { BaseResponseDto } from '@/shared/dto';

export class SchoolTypeResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  schoolTypeId: string;

  @ApiProperty({ example: 'Special Education' })
  name: string;
}
