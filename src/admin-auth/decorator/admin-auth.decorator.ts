import { applyDecorators, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { AdminGuard } from '@/admin-auth/guard';

export function AdminAuth() {
  return applyDecorators(
    UseGuards(AdminGuard),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({
      description: 'Missing, invalid or expired admin token',
    }),
    ApiForbiddenResponse({
      description: 'Authenticated staff member is not an admin',
    }),
  );
}
