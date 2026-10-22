import { ApiProperty } from '@nestjs/swagger';

import { BaseResponseDto } from '@/shared/dto';

export class TagResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '3f1c2a8e-5b7d-4e2f-9a6c-1d8e4b7a2c90' })
  tagId: string;

  @ApiProperty({ example: 'Technology' })
  name: string;

  @ApiProperty({
    type: Date,
    example: null,
    nullable: true,
    description: 'set when the tag is deactivated; null while active',
  })
  deactivatedAt: Date | null;
}
