import { OmitType } from '@nestjs/swagger';

import { CreateContactEmploymentHistoryDto } from './create-contact-employment-history.dto';

// The experience always belongs to the logged-in candidate, so contactId
// comes from the session, not the body.
export class CreateCandidateEmploymentHistoryDto extends OmitType(
  CreateContactEmploymentHistoryDto,
  ['contactId'] as const,
) {}
