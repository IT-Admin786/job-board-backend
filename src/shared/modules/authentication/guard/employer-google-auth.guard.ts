import {
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import { IS_EMPLOYER_GOOGLE_OAUTH_ENABLED, STRATEGY } from '@/shared/constants';

// Same as GoogleAuthGuard, for employer sign-in.
@Injectable()
export class EmployerGoogleAuthGuard extends AuthGuard(
  STRATEGY.EMPLOYER_GOOGLE_STRATEGY,
) {
  override canActivate(context: ExecutionContext) {
    if (!IS_EMPLOYER_GOOGLE_OAUTH_ENABLED) {
      throw new NotFoundException('Google sign-in is not configured');
    }

    return super.canActivate(context);
  }
}
