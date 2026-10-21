import { PartialType } from '@nestjs/swagger';

import { SaveEmployerAccountDto } from './save-employer-account.dto';

// Every field is optional. A nested array that is sent replaces all of the
// employer's existing rows of that kind; one that is left out is not touched.
export class UpdateEmployerAccountDto extends PartialType(
  SaveEmployerAccountDto,
) {}
