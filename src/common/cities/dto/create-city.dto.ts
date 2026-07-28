import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateCityDto {
  @ApiProperty({
    description: 'name of city',
    example: 'Navi Mumbai',
  })
  @IsString()
  @MaxLength(100)
  @MinLength(2)
  name: string;

  @ApiProperty({
    description: 'state id of state',
    example: 1,
  })
  @Type(() => Number)
  @IsNumber()
  stateId: number;

  @ApiPropertyOptional({
    description: 'code of the city',
    example: 'PL',
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  @MinLength(2)
  code?: string;
}
