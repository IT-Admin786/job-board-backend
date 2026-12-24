import { PartialType, PickType } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, Matches, MaxLength } from 'class-validator';

import { MobileField, StringField, UuidField } from '@/shared/decorators';
import { PreferredContactMethod } from '@/shared/types';
import { CreateContactDto } from './create-contact.dto';

// Every field is optional; only the fields sent are changed. The fields
// picked from CreateContactDto accept null in validation (PartialType's
// IsOptional); ContactsService rejects null for those whose columns can't
// hold it. preferredContactMethod takes null to clear it; mobile, city,
// state and zipCode reject it. The profile image is sent as the
// profileImage file, not as a URL.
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
  // Never selects the contact to update: only compared with the signed-in
  // one, whose session may have changed since the form was loaded.
  @UuidField({
    description:
      'contactId of the profile being edited, as returned by GET. The update is refused with a 409 when another account is signed in. Required for employers.',
    optional: true,
  })
  contactId?: string;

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

  @StringField({
    description: 'How the candidate prefers to be contacted; null clears it',
    enum: PreferredContactMethod,
    example: PreferredContactMethod.EMAIL,
    optional: true,
    nullable: true,
  })
  @IsEnum(PreferredContactMethod)
  preferredContactMethod?: PreferredContactMethod;
}
