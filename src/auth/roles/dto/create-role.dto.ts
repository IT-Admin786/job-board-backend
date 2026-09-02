import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

import { CreateRoleDtoTransform } from '@/auth/roles/type';
import { IsAlphaWithSpaces } from '@/shared/decorators';
import { NameField } from '@/shared/decorators/swagger/common';

export class CreateRoleDto {
  @NameField({
    description: 'Name of the role',
    example: 'Admin',
  })
  @Transform(({ value }: CreateRoleDtoTransform) => value.toLowerCase())
  @IsAlphaWithSpaces()
  name: string;

  @ApiProperty({
    description: 'Priority of the role',
    example: 10,
  })
  @IsOptional()
  priority: number;

  @ApiProperty({
    description: 'Deactivated status of the role',
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  deactivated: boolean;

  @ApiProperty({
    description: 'Description of the role',
    example: 'This role is for this, and that',
  })
  @IsOptional()
  @IsString()
  description?: string;
}
