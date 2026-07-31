import { PartialType } from '@nestjs/swagger';

import { CreateContactCertificationDto } from './create-contact-certification.dto';

export class UpdateContactCertificationDto extends PartialType(
  CreateContactCertificationDto,
) {}
