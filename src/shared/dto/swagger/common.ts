import { ApiProperty } from '@nestjs/swagger';
import { IsLatitude, IsLongitude } from 'class-validator';

export class CoordinatesDto {
  @ApiProperty({
    description: 'latitude',
    example: 12.971599,
  })
  @IsLatitude()
  latitude: number;

  @ApiProperty({
    description: 'longitude',
    example: 77.594563,
  })
  @IsLongitude()
  longitude: number;
}
