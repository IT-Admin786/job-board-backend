import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

import { Type } from 'class-transformer';

export class FilterCountryDto {
  @ApiPropertyOptional({
    description: 'name of country',
    example: 'india',
  })
  @IsString()
  @IsOptional()
  name?: string;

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
    example: true,
  })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  showDeactivated?: boolean;
}
