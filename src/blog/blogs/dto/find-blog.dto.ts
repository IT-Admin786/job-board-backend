import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';

import { BlogFilterStatusEnum, BlogSortByEnum } from '@/blog/types';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindBlogDto extends BaseFilterRequestDto {
  @ApiPropertyOptional({
    description:
      'blog status filter; defaults to all and supports draft, published, ' +
      'and archived',
    enum: BlogFilterStatusEnum,
  })
  @IsOptional()
  @IsEnum(BlogFilterStatusEnum)
  status?: BlogFilterStatusEnum;

  @ApiPropertyOptional({
    description: 'category (tag) id; only blogs with this tag are returned',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  tagId?: string;

  @ApiPropertyOptional({
    description: 'sort order; defaults to newest',
    enum: BlogSortByEnum,
    default: BlogSortByEnum.NEWEST,
  })
  @IsOptional()
  @IsEnum(BlogSortByEnum)
  sortBy?: BlogSortByEnum;
}

export class FindBlogPublicDto extends BaseFilterRequestDto {}
