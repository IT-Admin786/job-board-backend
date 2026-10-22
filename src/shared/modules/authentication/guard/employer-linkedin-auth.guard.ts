import {
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import {
  IS_EMPLOYER_LINKEDIN_OAUTH_ENABLED,
  STRATEGY,
} from '@/shared/constants';

// Same as LinkedinAuthGuard, for employer sign-in.
@Injectable()
export class EmployerLinkedinAuthGuard extends AuthGuard(
  STRATEGY.EMPLOYER_LINKEDIN_STRATEGY,
) {
  override canActivate(context: ExecutionContext) {
    if (!IS_EMPLOYER_LINKEDIN_OAUTH_ENABLED) {
      throw new NotFoundException('LinkedIn sign-in is not configured');
    }

    return super.canActivate(context);
  }
}
