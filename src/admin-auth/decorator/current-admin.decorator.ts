import { createParamDecorator, ExecutionContext } from '@nestjs/common';

import { RequestWithAdmin } from '@/admin-auth/guard';
import { StaffEntity } from '@/auth/staffs/entity';

// Use inside a route protected by @AdminAuth() to get the authenticated
// staff member (as loaded fresh from the DB by AdminGuard).
export const CurrentAdmin = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): StaffEntity => {
    const request = ctx.switchToHttp().getRequest<RequestWithAdmin>();
    return request.admin as StaffEntity;
  },
);
