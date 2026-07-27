import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateStateDto {
  @ApiProperty({
    description: 'name of the state',
    example: 'Maharashtra',
  })
  @IsString()
  name: string;

  @ApiPropertyOptional({
    description: 'code of state',
    example: 'MH',
  })
  @IsString()
  @MaxLength(20)
  @IsOptional()
  code?: string;

  @ApiProperty({
    description: 'country id of country',
    example: 1,
  })
  @Type(() => Number)
  @IsNumber()
  countryId: number;
}
