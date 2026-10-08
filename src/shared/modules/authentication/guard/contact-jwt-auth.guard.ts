import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import { STRATEGY } from '@/shared/constants';

@Injectable()
export class ContactJwtAuthGuard extends AuthGuard(
  STRATEGY.CONTACT_JWT_STRATEGY,
) {}
