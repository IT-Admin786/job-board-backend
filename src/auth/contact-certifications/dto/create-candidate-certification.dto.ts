import { OmitType } from '@nestjs/swagger';

import { CreateContactCertificationDto } from './create-contact-certification.dto';

// The certification always belongs to the logged-in candidate, so contactId
// comes from the session, not the body.
export class CreateCandidateCertificationDto extends OmitType(
  CreateContactCertificationDto,
  ['contactId'] as const,
) {}
