import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

import { ContactEntity } from '@/auth/contacts/entity';
import { StaffEntity } from '@/auth/staffs/entity';
import {
  AuthSubjectEnum,
  ContactAuthInfo,
} from '@/shared/modules/authentication/type';

// Use inside a route protected by @StaffAuth() to get the authenticated
// staff member (as loaded fresh from the DB by StaffJwtStrategy).
export const CurrentStaff = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): StaffEntity => {
    const request = ctx.switchToHttp().getRequest<Request>();
    return request.user as StaffEntity;
  },
);

// Use inside a route protected by @ContactAuth().
export const CurrentContact = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): ContactEntity => {
    const request = ctx.switchToHttp().getRequest<Request>();
    return request.user as ContactEntity;
  },
);

// Use inside a route protected by @ContactAuth(), which accepts candidate and
// employer sessions: whether this is an employer one. A contact's role can
// change during a session, so the role alone doesn't tell.
export const IsEmployerSession = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): boolean => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const authInfo = request.authInfo as ContactAuthInfo | undefined;
    return authInfo?.type === AuthSubjectEnum.EMPLOYER;
  },
);
