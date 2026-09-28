import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  MinLength,
} from 'class-validator';

import { onlyNumeric } from '@/shared/constants/regex';
import {
  BooleanField,
  DateField,
  GenderField,
  NameField,
  StringArrayField,
  StringField,
  UrlField,
  UuidField,
} from '@/shared/decorators';
import { GenderEnum } from '@/shared/types';

export class CreateContactDto {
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

  @ApiProperty({
    description: 'Password for the contact account',
    example: 'S3curePass!',
  })
  @IsString()
  @MinLength(8)
  password: string;

  @GenderField({ description: 'Gender of the contact', optional: true })
  gender?: GenderEnum;

  @DateField({
    description: 'Date of birth of the contact',
    example: '1990-01-01',
    optional: true,
  })
  dob?: string;

  @StringArrayField({
    description: 'Emails of the contact',
    example: ['tabish@everyspecialchild.com'],
    optional: true,
  })
  @IsEmail({}, { each: true })
  emails?: string[];

  // Same per-item rules as MobileField.
  @StringArrayField({
    description: 'Mobile numbers of the contact',
    example: ['5551234567'],
    optional: true,
  })
  @Length(6, 20, { each: true })
  @Matches(onlyNumeric, { each: true })
  mobiles?: string[];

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

  @UrlField({
    description: 'Website URL of the contact',
    example: 'https://tabishkhan.com',
    optional: true,
  })
  websiteUrl?: string;

  @UrlField({
    description: 'Profile URL of the contact',
    example: 'https://tabishkhan.com/profile',
    optional: true,
  })
  profileUrl?: string;

  @ApiPropertyOptional({
    description: 'Credits earned beyond degree',
    example: 12,
  })
  @IsOptional()
  @IsInt()
  creditsBeyondDegree?: number;

  @BooleanField({
    description: 'Deactivated status of the contact',
    example: false,
    optional: true,
  })
  deactivated?: boolean;

  @UuidField({
    description: 'Role id assigned to the contact',
    example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
  })
  roleId: string;
}
