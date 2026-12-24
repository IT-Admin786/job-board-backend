import { ExecutionContext, Injectable } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';

import { STRATEGY } from '@/shared/constants';
import { AuthSubjectEnum } from '@/shared/modules/authentication/type';
import { refreshAccessTokenFromCookie } from '@/shared/modules/authentication/utils';

// An expired or missing access token is replaced from the employer refresh
// cookie (see refreshAccessTokenFromCookie).
@Injectable()
export class EmployerJwtAuthGuard extends AuthGuard(
  STRATEGY.EMPLOYER_JWT_STRATEGY,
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
        [AuthSubjectEnum.EMPLOYER],
        error,
      );

      if (!isRefreshed) {
        throw error;
      }

      return (await super.canActivate(context)) as boolean;
    }
  }
}
