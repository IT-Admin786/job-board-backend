import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateContactLanguageDto } from './create-contact-language.dto';

// A language can't be moved to another contact, so contactId isn't
// updatable.
export class UpdateContactLanguageDto extends PartialType(
  OmitType(CreateContactLanguageDto, ['contactId'] as const),
) {}
