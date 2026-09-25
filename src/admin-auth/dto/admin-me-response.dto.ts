import { ApiProperty } from '@nestjs/swagger';

export class AdminMeResponseDto {
  @ApiProperty({
    example: true,
  })
  authorized: boolean;
}
