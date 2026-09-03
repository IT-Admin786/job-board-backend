import { MinLength } from 'class-validator';

import {
  BooleanField,
  EmailField,
  NameField,
  StringField,
  UrlField,
  UuidField,
} from '@/shared/decorators';

export class CreateStaffDto {
  @NameField({
    description: 'First name of the staff member',
    example: 'Vikrant',
  })
  firstName: string;

  @NameField({
    description: 'Last name of the staff member',
    example: 'Tiwari',
    optional: true,
  })
  lastName?: string;

  @EmailField({
    description: 'Email of the staff member',
    example: 'vikrant@everyspecialchild.com',
  })
  email: string;

  @StringField({
    description: 'Password for the staff account',
    example: 'S3curePass!',
  })
  @MinLength(8)
  password: string;

  @UrlField({
    description: 'Profile URL of the staff member',
    example: 'https://job-board.com/image-url',
    optional: true,
  })
  profileUrl?: string;

  @BooleanField({
    description: 'Deactivated status of the staff member',
    example: false,
    optional: true,
  })
  deactivated?: boolean;

  @UuidField({
    description: 'Staff role id assigned to the staff member',
    example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
    optional: true,
  })
  staffRoleId: string;
}
