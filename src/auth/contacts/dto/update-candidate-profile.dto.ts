import { IsInt, ValidateIf } from 'class-validator';

import {
  DateField,
  GenderField,
  MobileField,
  NameField,
  NumberField,
  StringField,
  UrlField,
} from '@/shared/decorators';
import { GenderEnum } from '@/shared/types';

// Every field is optional: a field left out keeps its value. The email is left
// out: it's the login address, and changing it here would skip verifying the
// new one (same as UpdateEmployerAccountDto).
export class UpdateCandidateProfileDto {
  @NameField({
    description: 'First name of the candidate',
    example: 'John',
    optional: true,
  })
  // Optional, but the column is not nullable: null is rejected, not saved.
  @ValidateIf((_, value) => value !== undefined)
  firstName?: string;

  @NameField({
    description: 'Last name of the candidate',
    example: 'Doe',
    optional: true,
  })
  lastName?: string;

  @MobileField({
    description: 'Mobile number of the candidate; replaces the current one',
    example: '5551234567',
    optional: true,
  })
  mobile?: string;

  @GenderField({ description: 'Gender of the candidate', optional: true })
  gender?: GenderEnum;

  @DateField({
    description: 'Date of birth of the candidate',
    example: '1990-01-01',
    optional: true,
  })
  dob?: string;

  @StringField({
    description: 'Short professional summary of the candidate',
    example: 'Special education teacher with 6 years of experience',
    optional: true,
  })
  bio?: string;

  @UrlField({
    description: 'Linkedin URL of the candidate',
    example: 'https://linkedin.com/in/johndoe',
    optional: true,
  })
  linkedinUrl?: string;

  @UrlField({
    description: 'Personal website URL of the candidate',
    example: 'https://johndoe.com',
    optional: true,
  })
  websiteUrl?: string;

  @NumberField({
    description: 'Credits earned beyond the highest degree',
    example: 12,
    minimum: 0,
    optional: true,
  })
  @IsInt()
  creditsBeyondDegree?: number;
}
