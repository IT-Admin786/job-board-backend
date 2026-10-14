import { PartialType } from '@nestjs/mapped-types';

import { CreateContactAddressDto } from './create-contact-address.dto';

export class UpdateContactAddressDto extends PartialType(
  CreateContactAddressDto,
) {}
