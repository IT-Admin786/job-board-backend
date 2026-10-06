import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { TagSortByEnum } from '@/blog/tags/types';
import { TagStatusEnum } from '@/blog/types';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindTagPublicDto extends BaseFilterRequestDto {
  @ApiPropertyOptional({
    description: 'sort order, defaults to newest first',
    enum: TagSortByEnum,
  })
  @IsOptional()
  @IsEnum(TagSortByEnum)
  sortBy?: TagSortByEnum;
}

export class FindTagDto extends FindTagPublicDto {
  @ApiPropertyOptional({
    description: 'tag status',
    enum: TagStatusEnum,
  })
  @IsOptional()
  @IsEnum(TagStatusEnum)
  status?: TagStatusEnum;
}
