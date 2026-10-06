import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import { STAFF_JWT_STRATEGY } from '@/shared/modules/authentication/constants';

@Injectable()
export class StaffJwtAuthGuard extends AuthGuard(STAFF_JWT_STRATEGY) {}
