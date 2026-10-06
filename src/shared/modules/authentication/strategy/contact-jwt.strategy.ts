import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { env } from '@/env';
import {
  CONTACT_ACCESS_TOKEN_COOKIE,
  CONTACT_JWT_STRATEGY,
} from '@/shared/modules/authentication/constants';
import {
  AccessTokenPayload,
  AuthSubjectEnum,
} from '@/shared/modules/authentication/type';
import { fromCookie } from '@/shared/modules/authentication/utils';

// Same as StaffJwtStrategy, for contacts.
@Injectable()
export class ContactJwtStrategy extends PassportStrategy(
  Strategy,
  CONTACT_JWT_STRATEGY,
) {
  constructor(private readonly contactsService: ContactsService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        fromCookie(CONTACT_ACCESS_TOKEN_COOKIE),
      ]),
      ignoreExpiration: false,
      secretOrKey: env.JWT_ACCESS_SECRET,
    });
  }

  async validate(payload: AccessTokenPayload): Promise<ContactEntity> {
    if (payload.type !== AuthSubjectEnum.CONTACT) {
      throw new UnauthorizedException(
        'Invalid or expired authentication token',
      );
    }

    const contact = await this.contactsService.findOneByIdForAuth(payload.sub);

    if (!contact || contact.deactivatedAt !== null) {
      throw new UnauthorizedException(
        'Invalid or expired authentication token',
      );
    }

    return contact;
  }
}
