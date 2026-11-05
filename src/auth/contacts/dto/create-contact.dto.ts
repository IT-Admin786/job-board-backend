import { IsEmail, MinLength } from 'class-validator';

import {
  BooleanField,
  DateField,
  GenderField,
  MobileArrayField,
  NameField,
  StringArrayField,
  StringField,
  UrlField,
  UuidField,
} from '@/shared/decorators';
import { GenderEnum } from '@/shared/types';

export class CreateContactDto {
  @UrlField({
    description: 'Profile URL of the contact',
    example: 'https://tabishkhan.com/profile',
    optional: true,
  })
  profileUrl?: string;

  @NameField({
    description: 'First name of the contact',
    example: 'Tabish',
  })
  firstName: string;

  @NameField({
    description: 'Last name of the contact',
    example: 'Khan',
    optional: true,
  })
  lastName?: string;

  @UuidField({
    description: 'Role id assigned to the contact',
    example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
    optional: true,
  })
  schoolId?: string;

  @UuidField({
    description: 'Role id assigned to the contact',
    example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
  })
  roleId: string;

  @GenderField({ description: 'Gender of the contact', optional: true })
  gender?: GenderEnum;

  @DateField({
    description: 'Date of birth of the contact',
    example: '1990-01-01',
    optional: true,
  })
  dob?: string;

  @StringField({
    description: 'Bio of the contact',
    example: 'A short bio about the contact',
    optional: true,
  })
  bio?: string;

  @UrlField({
    description: 'Linkedin URL of the contact',
    example: 'https://linkedin.com/in/tabishkhan',
    optional: true,
  })
  linkedinUrl?: string;

  @BooleanField({
    description: 'Deactivated status of the contact',
    example: false,
    optional: true,
  })
  deactivated?: boolean;

  @BooleanField({
    description:
      'Do Not Disturb: staff and employers cannot mail or call the contact',
    example: false,
    optional: true,
  })
  dnd?: boolean;

  @StringField({
    description: 'Password for the contact account',
    example: 'S3curePass!',
    optional: true,
  })
  @MinLength(8)
  password?: string;

  @StringArrayField({
    description: 'Emails of the contact',
    example: ['tabish@everyspecialchild.com'],
    optional: true,
  })
  @IsEmail({}, { each: true })
  emails?: string[];

  // Same per-item rules as MobileField.
  @MobileArrayField({
    description: 'Mobile numbers of the contact',
    example: ['5551234567'],
    optional: true,
  })
  mobiles?: string[];
}
