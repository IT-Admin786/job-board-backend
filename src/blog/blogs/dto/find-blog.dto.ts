import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { BlogFilterStatusEnum } from '@/blog/types';
import { BooleanField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindBlogDto extends BaseFilterRequestDto {
  @ApiPropertyOptional({
    description:
      'blog status, defaults to all (draft and published); ignored when ' +
      'archived is true',
    enum: BlogFilterStatusEnum,
  })
  @IsOptional()
  @IsEnum(BlogFilterStatusEnum)
  status?: BlogFilterStatusEnum;

  @BooleanField({
    description: 'list only archived blogs instead, defaults to false',
    example: false,
    optional: true,
  })
  archived?: boolean;
}

export class FindBlogPublicDto extends BaseFilterRequestDto {}
