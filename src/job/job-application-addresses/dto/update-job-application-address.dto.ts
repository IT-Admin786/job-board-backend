import { PartialType } from '@nestjs/swagger';

import { CreateJobApplicationAddressDto } from './create-job-application-address.dto';

export class UpdateJobApplicationAddressDto extends PartialType(
  CreateJobApplicationAddressDto,
) {}
