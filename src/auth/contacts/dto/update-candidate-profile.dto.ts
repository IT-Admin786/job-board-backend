import { ApiPropertyOptional, PartialType, PickType } from '@nestjs/swagger';
import { IsInt, ValidateIf } from 'class-validator';

import {
  MobileField,
  NameField,
  NumberField,
  UrlField,
} from '@/shared/decorators';
import { CreateContactDto } from './create-contact.dto';

// Every field is optional: a field left out keeps its value. The email is left
// out: it's the login address, and changing it here would skip verifying the
// new one (same as UpdateEmployerAccountDto).
export class UpdateCandidateProfileDto extends PartialType(
  PickType(CreateContactDto, [
    'lastName',
    'gender',
    'dob',
    'bio',
    'linkedinUrl',
  ] as const),
) {
  // Optional, but the column is not nullable: null is rejected, not saved.
  // NameField's optional mode would let null through, so it's skipped only
  // when left out.
  @ApiPropertyOptional()
  @ValidateIf((_, value) => value !== undefined)
  @NameField({
    description: 'First name of the candidate',
    example: 'John',
  })
  firstName?: string;

  @MobileField({
    description: 'Mobile number of the candidate; replaces the current one',
    example: '5551234567',
    optional: true,
  })
  mobile?: string;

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
    // The column is a PostgreSQL integer.
    maximum: 2147483647,
    optional: true,
  })
  @IsInt()
  creditsBeyondDegree?: number;
}
