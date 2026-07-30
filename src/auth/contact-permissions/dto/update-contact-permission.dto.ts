import { PartialType } from '@nestjs/swagger';

import { CreateContactPermissionDto } from '@/auth/contact-permissions/dto';

export class UpdateContactPermissionDto extends PartialType(
  CreateContactPermissionDto,
) {}
