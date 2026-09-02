import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';

import { CreateStaffRoleDtoTransform } from '@/auth/staff-roles/types';
import { IsAlphaWithSpaces } from '@/shared/decorators';
import {
  NameField,
  NumberField,
  StringField,
} from '@/shared/decorators/swagger/common';

export class CreateStaffRoleDto {
  @NameField({
    description: 'Name of the staff role',
    example: 'Admin',
  })
  @Transform(({ value }: CreateStaffRoleDtoTransform) => value.toLowerCase())
  @IsAlphaWithSpaces()
  name: string;

  @NumberField({
    description: 'Priority of the staff role',
    example: 10,
    optional: true,
  })
  priority?: number;

  @ApiProperty({
    description: 'Deactivated status of the staff role',
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  deactivated?: boolean;

  @StringField({
    description: 'Description of the staff role',
    example: 'This staff role is for this, and that',
    optional: true,
  })
  description?: string;
}
