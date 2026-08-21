import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateStateDto {
  @ApiProperty({
    description: 'name of the state',
    example: 'Maharashtra',
  })
  @IsString()
  @MaxLength(100)
  @MinLength(2)
  name: string;

  @ApiPropertyOptional({
    description: 'code of state',
    example: 'MH',
  })
  @IsString()
  @MaxLength(20)
  @MinLength(2)
  @IsOptional()
  code?: string;

  @ApiProperty({
    description: 'country id of country',
    example: 1,
  })
  @Type(() => Number)
  @IsNumber()
  countryId: number;

  @ApiProperty({
    description: 'Deactivated status of the state',
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  deactivated: boolean;
}
