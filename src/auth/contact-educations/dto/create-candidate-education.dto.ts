import { OmitType } from '@nestjs/swagger';

import { CreateContactEducationDto } from './create-contact-education.dto';

// The education always belongs to the logged-in candidate, so contactId
// comes from the session, not the body.
export class CreateCandidateEducationDto extends OmitType(
  CreateContactEducationDto,
  ['contactId'] as const,
) {}
