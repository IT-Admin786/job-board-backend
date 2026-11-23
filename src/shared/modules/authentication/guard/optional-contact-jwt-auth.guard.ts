import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import { STRATEGY } from '@/shared/constants';

// Same as ContactJwtAuthGuard, but a missing or invalid token leaves the
// request anonymous (user is null) instead of rejecting it.
@Injectable()
export class OptionalContactJwtAuthGuard extends AuthGuard(
  STRATEGY.CONTACT_JWT_STRATEGY,
) {
  handleRequest<TUser>(_error: unknown, user: TUser | false): TUser {
    return (user || null) as TUser;
  }
}
