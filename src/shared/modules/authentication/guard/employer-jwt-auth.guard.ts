import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import { STRATEGY } from '@/shared/constants';

@Injectable()
export class EmployerJwtAuthGuard extends AuthGuard(
  STRATEGY.EMPLOYER_JWT_STRATEGY,
) {}
