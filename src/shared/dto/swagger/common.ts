import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsLatitude, IsLongitude, IsOptional } from 'class-validator';

export class CoordinatesDto {
  @ApiPropertyOptional({
    description: 'latitude',
    example: 12.971599,
  })
  @IsOptional()
  @IsLatitude()
  latitude?: number;

  @ApiPropertyOptional({
    description: 'longitude',
    example: 77.594563,
  })
  @IsOptional()
  @IsLongitude()
  longitude?: number;
}
