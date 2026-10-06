import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-google-oauth20';
import type { StateStore } from 'passport-oauth2';

import { env } from '@/env';
import {
  GOOGLE_OAUTH_STATE_COOKIE,
  GOOGLE_STRATEGY,
} from '@/shared/modules/authentication/constants';
import { OauthProfile } from '@/shared/modules/authentication/type';
import { OauthStateStore } from '@/shared/modules/authentication/utils';

const GOOGLE_OAUTH_URL = `/api/${env.API_VERSION}/auth/contact/google`;

@Injectable()
export class GoogleStrategy extends PassportStrategy(
  Strategy,
  GOOGLE_STRATEGY,
) {
  constructor() {
    super({
      clientID: env.GOOGLE_CLIENT_ID as string,
      clientSecret: env.GOOGLE_CLIENT_SECRET as string,
      callbackURL: env.GOOGLE_CALLBACK_URL as string,
      scope: ['openid', 'email', 'profile'],
      store: new OauthStateStore(
        GOOGLE_OAUTH_STATE_COOKIE,
        GOOGLE_OAUTH_URL,
      ) as unknown as StateStore,
    });
  }

  validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
  ): OauthProfile {
    const email = profile.emails?.[0]?.value ?? profile._json.email ?? null;

    return {
      providerUserId: profile.id,
      email: email?.toLowerCase() ?? null,
      emailVerified: profile._json.email_verified === true,
      firstName: profile.name?.givenName || profile.displayName || 'User',
      lastName: profile.name?.familyName || null,
      profileUrl: profile.photos?.[0]?.value ?? null,
    };
  }
}
