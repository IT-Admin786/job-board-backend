import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateContactReferenceDto } from './create-contact-reference.dto';

// A reference can't be moved to another contact, so contactId isn't
// updatable.
export class UpdateContactReferenceDto extends PartialType(
  OmitType(CreateContactReferenceDto, ['contactId'] as const),
) {}
