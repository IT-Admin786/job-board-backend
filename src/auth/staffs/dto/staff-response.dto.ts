import { ApiProperty } from '@nestjs/swagger';

import { BaseResponseDto } from '@/shared/dto';

export class StaffResponseDto extends BaseResponseDto {
  @ApiProperty({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  staffId: string;

  @ApiProperty({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  staffRoleId: string;

  @ApiProperty({ example: 'Jane' })
  firstName: string;

  @ApiProperty({ example: 'Smith' })
  lastName: string;

  @ApiProperty({ example: 'jane.smith@everyspecialchild.com' })
  email: string;

  @ApiProperty({ example: 'https://everyspecialchild.com/staff/jane-smith' })
  profileUrl: string | null;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  deactivatedAt: Date | null;
}
