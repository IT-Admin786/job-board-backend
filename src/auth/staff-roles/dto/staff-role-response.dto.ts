import {
  BooleanField,
  DateField,
  NameField,
  NumberField,
  StringField,
  UuidField,
} from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class StaffRoleResponseDto extends BaseResponseDto {
  @UuidField({
    example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
  })
  staffRoleId: string;

  @NameField({
    example: 'Admin',
  })
  name: string;

  @StringField({
    example: 'This staff role is for this, and that',
    optional: true,
  })
  description?: string;

  @NumberField({
    example: 10,
    optional: true,
  })
  priority: number;

  @BooleanField({
    example: false,
    optional: true,
  })
  isSystemDefined: boolean;

  @DateField({
    example: '2026-01-01T00:00:00.000Z',
    optional: true,
  })
  deactivatedAt?: Date;
}
