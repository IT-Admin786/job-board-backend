import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { MediaTypeEnum } from '@/blog/types';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindMediaDto extends BaseFilterRequestDto {
  @ApiPropertyOptional({
    description: 'media type filter; defaults to all types',
    enum: MediaTypeEnum,
  })
  @IsOptional()
  @IsEnum(MediaTypeEnum)
  mediaType?: MediaTypeEnum;
}
