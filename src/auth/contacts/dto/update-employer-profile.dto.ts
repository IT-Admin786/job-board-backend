import { PartialType, PickType } from '@nestjs/swagger';

import { CreateContactDto } from './create-contact.dto';

// Every field is optional; only the fields sent are changed. The work email
// and mobile can't be changed here. The profile image is sent as the
// profileImage file, not as a URL.
export class UpdateEmployerProfileDto extends PartialType(
  PickType(CreateContactDto, [
    'firstName',
    'lastName',
    'bio',
    'linkedinUrl',
  ] as const),
) {}
