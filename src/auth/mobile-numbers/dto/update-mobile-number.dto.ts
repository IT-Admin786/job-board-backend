import { PartialType } from '@nestjs/swagger';

import { CreateMobileNumberDto } from './create-mobile-number.dto';

export class UpdateMobileNumberDto extends PartialType(CreateMobileNumberDto) {}
