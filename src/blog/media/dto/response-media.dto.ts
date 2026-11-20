import { ApiProperty, IntersectionType } from '@nestjs/swagger';

import { BaseResponseDto } from '@/shared/dto';
import { MediaTypeEnum } from '@/shared/types';

// The media fields shown wherever media is embedded in another resource's
// response, such as a blog's media.
export class PublicMediaResponseDto {
  @ApiProperty({ example: '9b2f6c1e-4d3a-4f7b-8e2c-5a1d7c9e3b40' })
  mediaId: string;

  @ApiProperty({
    example: 'https://example.com/uploads/blogs/media/autism-classroom.jpg',
  })
  fileUrl: string;

  @ApiProperty({ enum: MediaTypeEnum, example: MediaTypeEnum.IMAGE })
  mediaType: MediaTypeEnum;

  @ApiProperty({ type: String, example: 'image/jpeg', nullable: true })
  mimeType: string | null;

  @ApiProperty({
    type: String,
    example: 'Teacher reading with a student in a classroom',
    nullable: true,
  })
  altText: string | null;
}

export class MediaResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicMediaResponseDto,
) {
  @ApiProperty({ example: 'autism-classroom.jpg' })
  fileName: string;

  @ApiProperty({ type: Number, example: 204800, nullable: true })
  fileSize: number | null;
}
