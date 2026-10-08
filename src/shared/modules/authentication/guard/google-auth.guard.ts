import {
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import { IS_GOOGLE_OAUTH_ENABLED, STRATEGY } from '@/shared/constants';

// Without this check an unconfigured environment would 500 with passport's
// "Unknown authentication strategy" error.
@Injectable()
export class GoogleAuthGuard extends AuthGuard(STRATEGY.GOOGLE_STRATEGY) {
  override canActivate(context: ExecutionContext) {
    if (!IS_GOOGLE_OAUTH_ENABLED) {
      throw new NotFoundException('Google sign-in is not configured');
    }

    return super.canActivate(context);
  }
}
