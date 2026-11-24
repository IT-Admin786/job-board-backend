import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { BaseFilterRequestDto } from '@/shared/dto';
import { MediaTypeEnum } from '@/shared/types';

export class FindMediaDto extends BaseFilterRequestDto {
  @ApiPropertyOptional({
    description: 'media type filter; defaults to all types',
    enum: MediaTypeEnum,
  })
  @IsOptional()
  @IsEnum(MediaTypeEnum)
  mediaType?: MediaTypeEnum;
}
