import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateContactEmploymentHistoryDto } from './create-contact-employment-history.dto';

// An employment history can't be moved to another contact, so contactId
// isn't updatable.
export class UpdateContactEmploymentHistoryDto extends PartialType(
  OmitType(CreateContactEmploymentHistoryDto, ['contactId'] as const),
  // An omitted field is kept; an explicit null is validated, so it is
  // rejected unless the field itself allows null.
  { skipNullProperties: false },
) {}
