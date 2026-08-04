import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNumber,
  IsOptional,
  MaxLength,
  MinLength,
} from 'class-validator';

import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

export class FindCityDto extends BaseFilterRequestDto {
  @ApiPropertyOptional({
    description: 'state id of state',
    example: 1,
  })
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  stateId?: number;

  @ApiPropertyOptional({
    description: 'code of city',
    example: 'PL',
  })
  @IsOptional()
  @MaxLength(20)
  @MinLength(2)
  code?: string;

  @ApiPropertyOptional({
    description: 'Active status of city',
    example: ActiveStatusEnum.ALL,
    enum: ActiveStatusEnum,
  })
  @IsOptional()
  @IsEnum(ActiveStatusEnum)
  activeStatus?: ActiveStatusEnum;
}
