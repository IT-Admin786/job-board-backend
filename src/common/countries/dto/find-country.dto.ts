import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

export class FindCountryDto extends BaseFilterRequestDto {
  @ApiPropertyOptional({
    description: 'iso 2 code of country',
    example: 'IN',
  })
  @IsString()
  @IsOptional()
  @MaxLength(2)
  @MinLength(2)
  iso2Code?: string;

  @ApiPropertyOptional({
    description: 'iso 3 code of country',
    example: 'IND',
  })
  @IsString()
  @IsOptional()
  @MaxLength(3)
  @MinLength(3)
  iso3Code?: string;

  @ApiPropertyOptional({
    description: 'phone code of country',
    example: '+91',
  })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  phoneCode?: string;

  @ApiPropertyOptional({
    description: 'currency code of country',
    example: 'INR',
  })
  @IsString()
  @IsOptional()
  @MaxLength(3)
  currencyCode?: string;

  @ApiPropertyOptional({
    description: 'show deactivated countries',
    example: ActiveStatusEnum.ALL,
    enum: ActiveStatusEnum,
  })
  @IsOptional()
  @IsEnum(ActiveStatusEnum)
  activeStatus?: ActiveStatusEnum;
}
