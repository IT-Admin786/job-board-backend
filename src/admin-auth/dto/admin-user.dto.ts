import { ApiProperty } from '@nestjs/swagger';

export class AdminUserDto {
  @ApiProperty({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  staffId: string;

  @ApiProperty({ example: 'Jane' })
  firstName: string;

  @ApiProperty({ example: 'Smith', nullable: true })
  lastName: string | null;

  @ApiProperty({ example: 'jane.smith@everyspecialchild.com' })
  email: string;

  @ApiProperty({
    example: 'https://everyspecialchild.com/staff/jane-smith',
    nullable: true,
  })
  profileUrl: string | null;

  @ApiProperty({ example: 'admin' })
  role: string;
}
