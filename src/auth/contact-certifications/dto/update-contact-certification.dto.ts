import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateContactCertificationDto } from './create-contact-certification.dto';

// A certification can't be moved to another contact, so contactId isn't
// updatable.
export class UpdateContactCertificationDto extends PartialType(
  OmitType(CreateContactCertificationDto, ['contactId'] as const),
) {}
