import { ApiProperty } from '@nestjs/swagger';

import { MediaTypeEnum } from '@/blog/types';
import { BaseResponseDto } from '@/shared/dto';

export class MediaResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '9b2f6c1e-4d3a-4f7b-8e2c-5a1d7c9e3b40' })
  mediaId: string;

  @ApiProperty({ example: 'autism-classroom.jpg' })
  fileName: string;

  @ApiProperty({
    example: 'https://example.com/uploads/blogs/media/autism-classroom.jpg',
  })
  fileUrl: string;

  @ApiProperty({ enum: MediaTypeEnum, example: MediaTypeEnum.IMAGE })
  mediaType: MediaTypeEnum;

  @ApiProperty({ type: String, example: 'image/jpeg', nullable: true })
  mimeType: string | null;

  @ApiProperty({ type: Number, example: 204800, nullable: true })
  fileSize: number | null;

  @ApiProperty({
    type: String,
    example: 'Teacher reading with a student in a classroom',
    nullable: true,
  })
  altText: string | null;
}
