import { PartialType } from '@nestjs/swagger';

import { CreateContactReferenceDto } from './create-contact-reference.dto';

export class UpdateContactReferenceDto extends PartialType(
  CreateContactReferenceDto,
) {}
