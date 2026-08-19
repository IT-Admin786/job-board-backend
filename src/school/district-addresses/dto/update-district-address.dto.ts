import { PartialType } from '@nestjs/swagger';

import { CreateDistrictAddressDto } from './create-district-address.dto';

export class UpdateDistrictAddressDto extends PartialType(
  CreateDistrictAddressDto,
) {}
