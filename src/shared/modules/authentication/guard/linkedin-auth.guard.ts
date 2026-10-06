import {
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import {
  IS_LINKEDIN_OAUTH_ENABLED,
  LINKEDIN_STRATEGY,
} from '@/shared/modules/authentication/constants';

// Same as GoogleAuthGuard, for LinkedIn.
@Injectable()
export class LinkedinAuthGuard extends AuthGuard(LINKEDIN_STRATEGY) {
  override canActivate(context: ExecutionContext) {
    if (!IS_LINKEDIN_OAUTH_ENABLED) {
      throw new NotFoundException('LinkedIn sign-in is not configured');
    }

    return super.canActivate(context);
  }
}
