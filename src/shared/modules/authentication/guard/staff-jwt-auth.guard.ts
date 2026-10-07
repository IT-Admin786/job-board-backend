import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import { STRATEGY } from '@/shared/constants';

@Injectable()
export class StaffJwtAuthGuard extends AuthGuard(STRATEGY.STAFF_JWT_STRATEGY) {}
