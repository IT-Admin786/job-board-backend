import { PartialType } from '@nestjs/swagger';

import { CreateCertificationAreaDto } from './create-certification-area.dto';

export class UpdateCertificationAreaDto extends PartialType(
  CreateCertificationAreaDto,
) {}
