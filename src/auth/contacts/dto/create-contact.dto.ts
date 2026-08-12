import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MinLength,
} from 'class-validator';

import {
  DateField,
  EmailField,
  MobileCountryCodeField,
  MobileField,
  NameField,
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
  })
  lastName: string;

  @EmailField({
    description: 'Email of the contact',
    example: 'tabish@everyspecialchild.com',
  })
  email: string;

  @EmailField({
    description: 'Alternate email of the contact',
    example: 'tabish.khan.alt@example.com',
    optional: true,
  })
  alternateEmail?: string;

  @EmailField({
    description: 'Work email of the contact',
    example: 'tabish.khan@work.com',
    optional: true,
  })
  workEmail?: string;

  @EmailField({
    description: 'Alternate work email of the contact',
    example: 'tabish.khan.alt@work.com',
    optional: true,
  })
  alternateWorkEmail?: string;

  @MobileCountryCodeField({
    description: 'Country code of the mobile number',
    example: '1',
  })
  mobileCountryCode: string;

  @MobileField({
    description: 'Mobile number of the contact',
    example: '5551234567',
  })
  mobile: string;

  @MobileCountryCodeField({
    description: 'Country code of the alternate mobile number',
    example: '1',
    optional: true,
  })
  alternateMobileCountryCode?: string;

  @MobileField({
    description: 'Alternate mobile number of the contact',
    example: '5559876543',
    optional: true,
  })
  alternateMobile?: string;

  @MobileCountryCodeField({
    description: 'Country code of the work mobile number',
    example: '1',
    optional: true,
  })
  workMobileCountryCode?: string;

  @MobileField({
    description: 'Work mobile number of the contact',
    example: '5551112222',
    optional: true,
  })
  workMobile?: string;

  @ApiProperty({
    description: 'Password for the contact account',
    example: 'S3curePass!',
  })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiPropertyOptional({
    description: 'Gender of the contact',
    enum: GenderEnum,
  })
  @IsOptional()
  @IsEnum(GenderEnum)
  gender?: GenderEnum;

  @DateField({
    description: 'Date of birth of the contact',
    example: '1990-01-01',
    optional: true,
  })
  dob?: string;

  @ApiPropertyOptional({
    description: 'Bio of the contact',
    example: 'A short bio about the contact',
  })
  @IsOptional()
  @IsString()
  bio?: string;

  @ApiPropertyOptional({
    description: 'Website URL of the contact',
    example: 'https://tabishkhan.com',
  })
  @IsOptional()
  @IsUrl()
  websiteUrl?: string;

  @ApiPropertyOptional({
    description: 'Profile URL of the contact',
    example: 'https://tabishkhan.com/profile',
  })
  @IsOptional()
  @IsUrl()
  profileUrl?: string;

  @ApiPropertyOptional({
    description: 'Credits earned beyond degree',
    example: 12,
  })
  @IsOptional()
  @IsInt()
  creditsBeyondDegree?: number;

  @ApiPropertyOptional({
    description: 'Deactivated status of the contact',
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  deactivated?: boolean;

  @ApiProperty({
    description: 'Role id assigned to the contact',
    example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
  })
  @IsUUID()
  roleId: string;
}
