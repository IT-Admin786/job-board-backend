import { ApiProperty } from '@nestjs/swagger';

import { AdminUserDto } from './admin-user.dto';

export class AdminMeResponseDto {
  @ApiProperty({
    example: true,
  })
  authorized: boolean;

  @ApiProperty({ type: AdminUserDto })
  user: AdminUserDto;
}
