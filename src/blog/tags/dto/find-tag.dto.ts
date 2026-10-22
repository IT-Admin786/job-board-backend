import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { TagSortByEnum } from '@/blog/tags/types';
import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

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
    description: 'tag status; defaults to all',
    enum: ActiveStatusEnum,
  })
  @IsOptional()
  @IsEnum(ActiveStatusEnum)
  status?: ActiveStatusEnum;
}
