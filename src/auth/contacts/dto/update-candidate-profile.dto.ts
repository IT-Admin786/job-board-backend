import { ApiPropertyOptional, PartialType, PickType } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, Matches, MaxLength } from 'class-validator';

import { MobileField, StringField } from '@/shared/decorators';
import { PreferredContactMethod } from '@/shared/types';
import { CreateContactDto } from './create-contact.dto';

// Every field is optional; only the fields sent are changed. Optional
// fields still accept null in validation (IsOptional), except mobile;
// ContactsService rejects null for the others whose columns can't hold it. The profile
// image is sent as the profileImage file, not as a URL.
export class UpdateCandidateProfileDto extends PartialType(
  PickType(CreateContactDto, [
    'firstName',
    'lastName',
    'gender',
    'dob',
    'bio',
    'linkedinUrl',
  ] as const),
) {
  @MobileField({
    description:
      'Mobile number of the candidate. Replaces all of their mobile numbers, alternate ones included.',
    example: '9175550184',
    optional: true,
    nullable: false,
  })
  mobile?: string;

  // city, state and zipCode are sent together; see ContactsService.
  @StringField({ description: 'City', example: 'Brooklyn', optional: true })
  @IsNotEmpty()
  @MaxLength(100)
  city?: string;

  @StringField({ description: 'State', example: 'New York', optional: true })
  @IsNotEmpty()
  @MaxLength(100)
  state?: string;

  @StringField({ description: 'US ZIP code', example: '11201', optional: true })
  @Matches(/^\d{5}(-\d{4})?$/, {
    message: 'zipCode must be a 5-digit ZIP code or ZIP+4',
  })
  zipCode?: string;

  // null clears it. Marked nullable in the schema only: nullable on the
  // field decorator would make validation reject null.
  @ApiPropertyOptional({ nullable: true })
  @StringField({
    description: 'How the candidate prefers to be contacted; null clears it',
    enum: PreferredContactMethod,
    example: PreferredContactMethod.EMAIL,
    optional: true,
  })
  @IsEnum(PreferredContactMethod)
  preferredContactMethod?: PreferredContactMethod;
}
