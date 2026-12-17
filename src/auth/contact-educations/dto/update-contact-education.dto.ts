import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateContactEducationDto } from './create-contact-education.dto';

// An education can't be moved to another contact, so contactId isn't
// updatable.
export class UpdateContactEducationDto extends PartialType(
  OmitType(CreateContactEducationDto, ['contactId'] as const),
  // An omitted field is kept; an explicit null is validated, so it is
  // rejected unless the field itself allows null.
  { skipNullProperties: false },
) {}
