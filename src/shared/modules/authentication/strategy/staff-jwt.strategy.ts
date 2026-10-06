import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { StaffEntity } from '@/auth/staffs/entity';
import { StaffsService } from '@/auth/staffs/service';
import { env } from '@/env';
import {
  STAFF_ACCESS_TOKEN_COOKIE,
  STAFF_JWT_STRATEGY,
} from '@/shared/modules/authentication/constants';
import {
  AccessTokenPayload,
  AuthSubjectEnum,
} from '@/shared/modules/authentication/type';
import { fromCookie } from '@/shared/modules/authentication/utils';

@Injectable()
export class StaffJwtStrategy extends PassportStrategy(
  Strategy,
  STAFF_JWT_STRATEGY,
) {
  constructor(private readonly staffsService: StaffsService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        fromCookie(STAFF_ACCESS_TOKEN_COOKIE),
      ]),
      ignoreExpiration: false,
      secretOrKey: env.JWT_ACCESS_SECRET,
    });
  }

  async validate(payload: AccessTokenPayload): Promise<StaffEntity> {
    if (payload.type !== AuthSubjectEnum.STAFF) {
      throw new UnauthorizedException(
        'Invalid or expired authentication token',
      );
    }

    const staff = await this.staffsService.findOneByIdForAuth(payload.sub);

    if (!staff || staff.deactivatedAt !== null) {
      throw new UnauthorizedException(
        'Invalid or expired authentication token',
      );
    }

    return staff;
  }
}
