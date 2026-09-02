import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MinLength,
} from 'class-validator';

import { EmailField, NameField } from '@/shared/decorators';

export class CreateStaffDto {
  @NameField({
    description: 'Name of the staff member',
    example: 'Jane Smith',
  })
  name: string;

  @EmailField({
    description: 'Email of the staff member',
    example: 'jane.smith@everyspecialchild.com',
  })
  email: string;

  @ApiProperty({
    description: 'Password for the staff account',
    example: 'S3curePass!',
  })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiPropertyOptional({
    description: 'Profile URL of the staff member',
    example: 'https://everyspecialchild.com/staff/jane-smith',
  })
  @IsOptional()
  @IsUrl()
  profileUrl?: string;

  @ApiPropertyOptional({
    description: 'Deactivated status of the staff member',
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  deactivated?: boolean;

  @ApiProperty({
    description: 'Staff role id assigned to the staff member',
    example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
  })
  @IsUUID()
  staffRoleId: string;
}
