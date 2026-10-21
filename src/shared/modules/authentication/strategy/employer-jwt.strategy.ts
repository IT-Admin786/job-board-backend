import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { env } from '@/env';
import { COOKIES, STRATEGY } from '@/shared/constants';
import {
  AccessTokenPayload,
  AuthSubjectEnum,
} from '@/shared/modules/authentication/type';
import { fromCookie } from '@/shared/utils';

// Same as ContactJwtStrategy, for employer tokens. The contact must still
// hold the employer role.
@Injectable()
export class EmployerJwtStrategy extends PassportStrategy(
  Strategy,
  STRATEGY.EMPLOYER_JWT_STRATEGY,
) {
  constructor(private readonly contactsService: ContactsService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        fromCookie(COOKIES.EMPLOYER_ACCESS_TOKEN_COOKIE),
      ]),
      ignoreExpiration: false,
      secretOrKey: env.JWT_ACCESS_SECRET,
    });
  }

  async validate(payload: AccessTokenPayload): Promise<ContactEntity> {
    if (payload.type !== AuthSubjectEnum.EMPLOYER) {
      throw new UnauthorizedException(
        'Invalid or expired authentication token',
      );
    }

    const contact = await this.contactsService.findOneByIdForAuth(payload.sub);

    if (
      !contact ||
      contact.deactivatedAt !== null ||
      !this.contactsService.isEmployer(contact)
    ) {
      throw new UnauthorizedException(
        'Invalid or expired authentication token',
      );
    }

    return contact;
  }
}
