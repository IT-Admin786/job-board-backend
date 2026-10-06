import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import { CONTACT_JWT_STRATEGY } from '@/shared/modules/authentication/constants';

@Injectable()
export class ContactJwtAuthGuard extends AuthGuard(CONTACT_JWT_STRATEGY) {}
