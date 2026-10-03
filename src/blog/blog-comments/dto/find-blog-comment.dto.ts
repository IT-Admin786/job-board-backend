import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { BlogCommentStatusEnum } from '@/blog/types';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindBlogCommentDto extends BaseFilterRequestDto {}

export class FindBlogCommentAdminDto extends BaseFilterRequestDto {
  @ApiPropertyOptional({
    description:
      'comment status; matches top-level comments and replies, keeping a ' +
      'top-level comment when any of its replies match',
    enum: BlogCommentStatusEnum,
  })
  @IsOptional()
  @IsEnum(BlogCommentStatusEnum)
  status?: BlogCommentStatusEnum;
}
