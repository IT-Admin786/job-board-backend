import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateContactAddressDto } from './create-contact-address.dto';

// An address can't be moved to another contact, so contactId isn't
// updatable.
export class UpdateContactAddressDto extends PartialType(
  OmitType(CreateContactAddressDto, ['contactId'] as const),
) {}
