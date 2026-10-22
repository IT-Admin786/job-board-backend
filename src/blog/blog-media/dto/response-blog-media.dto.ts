import { ApiProperty } from '@nestjs/swagger';

import { PublicMediaResponseDto } from '@/blog/media/dto';

export class BlogMediaResponseDto {
  @ApiProperty({ example: '5e8a1f2c-7b3d-4c9e-a6f1-2d4b8c7e9a01' })
  blogMediaId: string;

  @ApiProperty({ type: PublicMediaResponseDto })
  media: PublicMediaResponseDto;
}
