import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-google-oauth20';
import type { StateStore } from 'passport-oauth2';

import { env } from '@/env';
import { COOKIES, STRATEGY } from '@/shared/constants';
import { OauthProfile } from '@/shared/modules/authentication/type';
import { OauthStateStore } from '@/shared/modules/authentication/utils';

const GOOGLE_OAUTH_URL = `/api/${env.API_VERSION}/auth/contact/google`;

// Shared with EmployerGoogleStrategy, which only differs in its callback URL
// and state cookie.
export function googleStrategyOptions(
  callbackURL: string,
  stateCookie: COOKIES,
  oauthUrl: string,
) {
  return {
    clientID: env.GOOGLE_CLIENT_ID as string,
    clientSecret: env.GOOGLE_CLIENT_SECRET as string,
    callbackURL,
    scope: ['openid', 'email', 'profile'],
    store: new OauthStateStore(stateCookie, oauthUrl) as unknown as StateStore,
  };
}

export function mapGoogleProfile(profile: Profile): OauthProfile {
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

@Injectable()
export class GoogleStrategy extends PassportStrategy(
  Strategy,
  STRATEGY.GOOGLE_STRATEGY,
) {
  constructor() {
    super(
      googleStrategyOptions(
        env.GOOGLE_CALLBACK_URL as string,
        COOKIES.GOOGLE_OAUTH_STATE_COOKIE,
        GOOGLE_OAUTH_URL,
      ),
    );
  }

  validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
  ): OauthProfile {
    return mapGoogleProfile(profile);
  }
}
