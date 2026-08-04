import { PartialType } from '@nestjs/swagger';

import { CreateCertificationAreaTypeDto } from './create-certification-area-type.dto';

export class UpdateCertificationAreaTypeDto extends PartialType(
  CreateCertificationAreaTypeDto,
) {}
