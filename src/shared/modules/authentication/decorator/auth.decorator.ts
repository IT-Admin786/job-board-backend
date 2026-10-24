import { applyDecorators, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiUnauthorizedResponse } from '@nestjs/swagger';

import {
  ContactJwtAuthGuard,
  ContactOrEmployerJwtAuthGuard,
  EmployerJwtAuthGuard,
  StaffJwtAuthGuard,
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

// Same as StaffAuth(), for contacts (contact_access_token cookie).
export function ContactAuth() {
  return applyDecorators(
    UseGuards(ContactJwtAuthGuard),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({
      description: 'Missing, invalid or expired contact token',
    }),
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
