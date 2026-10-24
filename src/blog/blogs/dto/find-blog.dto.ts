import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { BlogFilterStatusEnum, BlogSortByEnum } from '@/blog/types';
import { StringField, UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

// Filters shared by the public and admin blog listings.
// Both listings can be scoped to one job category; without it every category is returned.
export class FindBlogPublicDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'category (tag) id; only blogs with this tag are returned',
    optional: true,
  })
  tagId?: string;

  @UuidField({
    description:
      'job category id; only blogs in this job category are returned',
    optional: true,
  })
  jobCategoryId?: string;

  @StringField({
    description: 'sort order; defaults to newest',
    optional: true,
    example: BlogSortByEnum.NEWEST,
    enum: BlogSortByEnum,
    default: BlogSortByEnum.NEWEST,
  })
  @IsEnum(BlogSortByEnum)
  sortBy?: BlogSortByEnum;
}

export class FindBlogDto extends FindBlogPublicDto {
  @ApiPropertyOptional({
    description:
      'blog status filter; defaults to all and supports draft, published, ' +
      'and archived',
    enum: BlogFilterStatusEnum,
  })
  @IsOptional()
  @IsEnum(BlogFilterStatusEnum)
  status?: BlogFilterStatusEnum;
}
