import { PartialType } from '@nestjs/mapped-types';

import { CreateContactEmploymentHistoryDto } from './create-contact-employment-history.dto';

export class UpdateContactEmploymentHistoryDto extends PartialType(
  CreateContactEmploymentHistoryDto,
) {}
