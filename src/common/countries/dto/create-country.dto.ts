import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateCountryDto {
  @ApiProperty({
    description: 'name of the country',
    example: 'India',
  })
  @IsString()
  @MaxLength(100)
  @MinLength(2)
  name: string;

  @ApiPropertyOptional({
    description: 'iso 2 code of country',
    example: 'IN',
  })
  @IsString()
  @MaxLength(2)
  @MinLength(2)
  @IsOptional()
  iso2Code?: string;

  @ApiPropertyOptional({
    description: 'iso 3 code of country',
    example: 'IND',
  })
  @IsString()
  @MaxLength(3)
  @MinLength(3)
  @IsOptional()
  iso3Code?: string;

  @ApiProperty({
    description: 'phone code of country',
    example: '+91',
  })
  @IsString()
  @MaxLength(20)
  phoneCode: string;

  @ApiProperty({
    description: 'currency code of country',
    example: 'INR',
  })
  @IsString()
  @MaxLength(3)
  currencyCode: string;

  @ApiPropertyOptional({
    description: 'time zone of country',
    example: 'INR',
  })
  @IsString()
  @IsOptional()
  timezone?: string;

  @ApiProperty({
    description: 'Deactivated status of the country',
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  deactivated: boolean;
}
