import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { BlogStatusEnum } from '@/blog/types';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindBlogDto extends BaseFilterRequestDto {
  @ApiPropertyOptional({
    description: 'blog status',
    enum: BlogStatusEnum,
  })
  @IsOptional()
  @IsEnum(BlogStatusEnum)
  status?: BlogStatusEnum;
}

export class FindBlogPublicDto extends BaseFilterRequestDto {}
