import { Transform } from 'class-transformer';

import { CreateRoleDtoTransform } from '@/auth/roles/type';
import { IsAlphaWithSpaces } from '@/shared/decorators';
import {
  BooleanField,
  NameField,
  NumberField,
  StringField,
} from '@/shared/decorators/swagger/common';

export class CreateRoleDto {
  @NameField({
    description: 'Name of the role',
    example: 'Admin',
  })
  @Transform(({ value }: CreateRoleDtoTransform) => value.toLowerCase())
  @IsAlphaWithSpaces()
  name: string;

  @NumberField({
    description: 'Priority of the role',
    example: 10,
    optional: true,
  })
  priority?: number;

  @BooleanField({
    description: 'Deactivated status of the role',
    example: false,
    optional: true,
  })
  deactivated?: boolean;

  @StringField({
    description: 'Description of the role',
    example: 'This role is for this, and that',
    optional: true,
  })
  description?: string;
}
