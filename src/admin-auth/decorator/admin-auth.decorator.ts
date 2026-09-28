import { applyDecorators, Type, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { AdminCookieGuard, AdminGuard } from '@/admin-auth/guard';

function buildAdminAuthDecorator(
  guard: Type<unknown>,
  missingTokenDescription: string,
  ...extra: MethodDecorator[]
) {
  return applyDecorators(
    UseGuards(guard),
    ApiUnauthorizedResponse({ description: missingTokenDescription }),
    ApiForbiddenResponse({
      description: 'Authenticated staff member is not an admin',
    }),
    ...extra,
  );
}

// Protects an admin route with a Bearer admin JWT (Authorization header) —
// for API clients.
//
// @Controller('admin/users')
// export class AdminUserController {
//   @Get()
//   @AdminAuth()
//   getUsers() { ... }
// }
export function AdminAuth() {
  return buildAdminAuthDecorator(
    AdminGuard,
    'Missing, invalid or expired admin token',
    ApiBearerAuth(),
  );
}

// Same checks as AdminAuth(), but reads the admin JWT from the
// `Authentication` cookie instead — for the admin webportal's browser
// session.
export function AdminCookieAuth() {
  return buildAdminAuthDecorator(
    AdminCookieGuard,
    'Missing, invalid or expired admin token cookie',
  );
}
