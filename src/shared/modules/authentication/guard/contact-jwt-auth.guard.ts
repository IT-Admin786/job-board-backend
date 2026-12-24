import { ExecutionContext, Injectable } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';

import { STRATEGY } from '@/shared/constants';
import { AuthSubjectEnum } from '@/shared/modules/authentication/type';
import { refreshAccessTokenFromCookie } from '@/shared/modules/authentication/utils';

// Accepts contact and employer tokens (see ContactJwtStrategy). An expired or
// missing access token is replaced from the refresh cookie of the session the
// request belongs to: the contact one when any contact cookie is present,
// the employer one only without contact cookies (see
// refreshAccessTokenFromCookie).
@Injectable()
export class ContactJwtAuthGuard extends AuthGuard(
  STRATEGY.CONTACT_JWT_STRATEGY,
) {
  constructor(private readonly moduleRef: ModuleRef) {
    super();
  }

  override async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      return (await super.canActivate(context)) as boolean;
    } catch (error) {
      const isRefreshed = await refreshAccessTokenFromCookie(
        this.moduleRef,
        context,
        [AuthSubjectEnum.CONTACT, AuthSubjectEnum.EMPLOYER],
        error,
      );

      if (!isRefreshed) {
        throw error;
      }

      return (await super.canActivate(context)) as boolean;
    }
  }
}
