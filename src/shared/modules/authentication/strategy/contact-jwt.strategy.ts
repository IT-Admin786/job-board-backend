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
  ContactAuthInfo,
} from '@/shared/modules/authentication/type';
import { fromCookie } from '@/shared/utils';

// Same as StaffJwtStrategy, for contacts.
@Injectable()
export class ContactJwtStrategy extends PassportStrategy(
  Strategy,
  STRATEGY.CONTACT_JWT_STRATEGY,
) {
  constructor(private readonly contactsService: ContactsService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        fromCookie(COOKIES.CONTACT_ACCESS_TOKEN_COOKIE),
        fromCookie(COOKIES.EMPLOYER_ACCESS_TOKEN_COOKIE),
      ]),
      ignoreExpiration: false,
      secretOrKey: env.JWT_ACCESS_SECRET,
    });
  }

  // The second item is set as request.authInfo (see IsEmployerSession).
  async validate(
    payload: AccessTokenPayload,
  ): Promise<[ContactEntity, ContactAuthInfo]> {
    const allowedSubjects = [AuthSubjectEnum.EMPLOYER, AuthSubjectEnum.CONTACT];
    if (!allowedSubjects.includes(payload.type)) {
      throw new UnauthorizedException(
        'Invalid or expired authentication token',
      );
    }

    const contact = await this.contactsService.findOneByIdForAuth(payload.sub);

    if (contact === null || contact.deactivatedAt !== null) {
      throw new UnauthorizedException(
        'Invalid or expired authentication token',
      );
    }

    return [contact, { type: payload.type }];
  }
}
