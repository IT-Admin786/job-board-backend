import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateContactCertificationDto } from './create-contact-certification.dto';

// A certification can't be moved to another contact, so contactId isn't
// updatable.
export class UpdateContactCertificationDto extends PartialType(
  OmitType(CreateContactCertificationDto, ['contactId'] as const),
  // An omitted field is kept; an explicit null is validated, so it is
  // rejected unless the field itself allows null.
  { skipNullProperties: false },
) {}
