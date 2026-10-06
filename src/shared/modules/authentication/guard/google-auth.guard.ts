import {
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import {
  GOOGLE_STRATEGY,
  IS_GOOGLE_OAUTH_ENABLED,
} from '@/shared/modules/authentication/constants';

// Without this check an unconfigured environment would 500 with passport's
// "Unknown authentication strategy" error.
@Injectable()
export class GoogleAuthGuard extends AuthGuard(GOOGLE_STRATEGY) {
  override canActivate(context: ExecutionContext) {
    if (!IS_GOOGLE_OAUTH_ENABLED) {
      throw new NotFoundException('Google sign-in is not configured');
    }

    return super.canActivate(context);
  }
}
