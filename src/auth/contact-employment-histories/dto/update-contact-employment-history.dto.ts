import { OmitType, PartialType } from '@nestjs/swagger';

import { DateField } from '@/shared/decorators';
import { CreateContactEmploymentHistoryDto } from './create-contact-employment-history.dto';

// An employment history can't be moved to another contact, so contactId
// isn't updatable.
export class UpdateContactEmploymentHistoryDto extends PartialType(
  OmitType(CreateContactEmploymentHistoryDto, ['contactId'] as const),
  // An omitted field is kept; an explicit null is validated, so it is
  // rejected unless the field itself allows null.
  { skipNullProperties: false },
) {
  @DateField({
    description:
      'updatedAt of the experience as last read; when sent, the update is ' +
      'rejected with 409 if the experience has changed since',
    example: '2025-02-02T00:00:00.000Z',
    optional: true,
  })
  lastUpdatedAt?: string;
}
