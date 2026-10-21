import { OmitType, PartialType } from '@nestjs/swagger';

import { SaveEmployerAccountDto } from './save-employer-account.dto';

// Every field is optional. The work email is left out: it's the login
// address, and changing it here would skip verifying the new one.
export class UpdateEmployerAccountDto extends PartialType(
  OmitType(SaveEmployerAccountDto, ['workEmail'] as const),
) {}
