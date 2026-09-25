import { ApiProperty, PickType } from '@nestjs/swagger';

import { StaffResponseDto } from '@/auth/staffs/dto';

class AdminUserDto extends PickType(StaffResponseDto, [
  'staffId',
  'firstName',
  'lastName',
  'email',
  'profileUrl',
] as const) {
  @ApiProperty({ example: 'admin' })
  role: string;
}

export class AdminMeResponseDto {
  @ApiProperty({ example: true })
  authorized: boolean;

  @ApiProperty({ type: AdminUserDto })
  user: AdminUserDto;
}
