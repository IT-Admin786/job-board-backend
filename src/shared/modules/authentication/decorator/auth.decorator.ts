import { applyDecorators, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiUnauthorizedResponse } from '@nestjs/swagger';

import {
  ContactJwtAuthGuard,
  ContactOrEmployerJwtAuthGuard,
  EmployerJwtAuthGuard,
  OptionalContactJwtAuthGuard,
  StaffJwtAuthGuard,
  TrustedOriginGuard,
} from '@/shared/modules/authentication/guard';

// Protects a route with a staff access token — Authorization: Bearer header
// or the staff_access_token cookie.
//
// @Get()
// @StaffAuth()
// findAll(@CurrentStaff() staff: StaffEntity) { ... }
export function StaffAuth() {
  return applyDecorators(
    UseGuards(StaffJwtAuthGuard),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({
      description: 'Missing, invalid or expired staff token',
    }),
  );
}

// Same as StaffAuth(), for contacts (contact_access_token cookie). A write
// authenticated by the cookie must also come from a trusted origin (CSRF, see
// TrustedOriginGuard); guards run in order, so a bad token is still a 401.
export function ContactAuth() {
  return applyDecorators(
    UseGuards(ContactJwtAuthGuard, TrustedOriginGuard),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({
      description: 'Missing, invalid or expired contact token',
    }),
  );
}

// For public routes that change their response for a signed-in contact. A
// missing or invalid contact token is not rejected; @CurrentContact() is then
// null.
export function OptionalContactAuth() {
  return applyDecorators(
    UseGuards(OptionalContactJwtAuthGuard),
    ApiBearerAuth(),
  );
}

// Same as StaffAuth(), for employers (employer_access_token cookie).
export function EmployerAuth() {
  return applyDecorators(
    UseGuards(EmployerJwtAuthGuard),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({
      description: 'Missing, invalid or expired employer token',
    }),
  );
}

// Accepts either a contact or an employer token (contact_access_token or
// employer_access_token cookie), for routes shared by both.
export function ContactOrEmployerAuth() {
  return applyDecorators(
    UseGuards(ContactOrEmployerJwtAuthGuard),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({
      description: 'Missing, invalid or expired contact or employer token',
    }),
  );
}
