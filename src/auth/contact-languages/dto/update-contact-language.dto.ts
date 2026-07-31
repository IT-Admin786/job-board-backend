import { PartialType } from '@nestjs/swagger';

import { CreateContactLanguageDto } from '@/auth/contact-languages/dto';

export class UpdateContactLanguageDto extends PartialType(
  CreateContactLanguageDto,
) {}
