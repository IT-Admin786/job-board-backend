import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { BlogFilterStatusEnum } from '@/blog/types';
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
}

export class FindBlogPublicDto extends BaseFilterRequestDto {}
