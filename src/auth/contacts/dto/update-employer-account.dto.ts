import { OmitType, PartialType } from '@nestjs/swagger';

import { SaveEmployerAccountDto } from './save-employer-account.dto';

// Every field is optional. The work email and mobile are left out: the
// email is changed through /contact-info, which verifies the new one first.
export class UpdateEmployerAccountDto extends PartialType(
  OmitType(SaveEmployerAccountDto, ['workEmail', 'mobile'] as const),
) {}
