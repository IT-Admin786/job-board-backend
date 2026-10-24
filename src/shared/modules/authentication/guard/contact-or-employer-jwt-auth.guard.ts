import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import { STRATEGY } from '@/shared/constants';

// Accepts a contact or an employer token; passport tries the strategies in
// order and uses the first that succeeds.
@Injectable()
export class ContactOrEmployerJwtAuthGuard extends AuthGuard([
  STRATEGY.CONTACT_JWT_STRATEGY,
  STRATEGY.EMPLOYER_JWT_STRATEGY,
]) {}
