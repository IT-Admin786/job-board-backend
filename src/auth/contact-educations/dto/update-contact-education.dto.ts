import { PartialType } from '@nestjs/swagger';

import { CreateContactEducationDto } from './create-contact-education.dto';

export class UpdateContactEducationDto extends PartialType(
  CreateContactEducationDto,
) {}
