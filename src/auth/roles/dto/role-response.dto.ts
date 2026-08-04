import { ApiProperty } from '@nestjs/swagger';

import { BaseResponseDto } from '@/shared/dto';

export class RoleResponseDto extends BaseResponseDto {
  @ApiProperty({
    example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
  })
  roleId: string;

  @ApiProperty({
    example: 'Admin',
  })
  name: string;

  @ApiProperty({
    example: 'This role is for this, and that',
  })
  description: string | null;

  @ApiProperty({
    example: 10,
  })
  priority: number;

  @ApiProperty({
    example: false,
  })
  isSystemDefined: boolean;

  @ApiProperty({
    example: '2026-01-01T00:00:00.000Z',
  })
  deactivatedAt: Date | null;
}
