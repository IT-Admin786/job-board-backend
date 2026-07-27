import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';

import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

export class FindStateDto extends BaseFilterRequestDto {
  @ApiPropertyOptional({
    description: 'code of state',
    example: 'MH',
  })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  @MinLength(2)
  code?: string;

  @ApiPropertyOptional({
    description: 'country id of country',
    example: 1,
  })
  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  countryId?: string;

  @ApiPropertyOptional({
    description: 'show deactivated countries',
    example: ActiveStatusEnum.ALL,
    enum: ActiveStatusEnum,
  })
  @IsOptional()
  @IsEnum(ActiveStatusEnum)
  activeStatus?: ActiveStatusEnum;
}
