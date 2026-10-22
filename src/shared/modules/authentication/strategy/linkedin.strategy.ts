import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import {
  InternalOAuthError,
  Strategy as OAuth2Strategy,
} from 'passport-oauth2';
import type { StateStore } from 'passport-oauth2';

import { env } from '@/env';
import { COOKIES, STRATEGY } from '@/shared/constants';
import {
  LinkedinUserInfo,
  OauthProfile,
} from '@/shared/modules/authentication/type';
import { OauthStateStore } from '@/shared/modules/authentication/utils';

const LINKEDIN_USERINFO_URL = 'https://api.linkedin.com/v2/userinfo';
const LINKEDIN_AUTHENTICATION_URL =
  'https://www.linkedin.com/oauth/v2/authorization';
const LINKEDIN_ACCESS_TOKEN_URL =
  'https://www.linkedin.com/oauth/v2/accessToken';
const LINKEDIN_OAUTH_URL = `/api/${env.API_VERSION}/auth/contact/linkedin`;

// New way for linkedin oauth using passport-oauth2 - old one is deprecated using passport-oauth2-linkedin
export class LinkedinOidcStrategy extends OAuth2Strategy {
  userProfile(
    accessToken: string,
    done: (err?: unknown, profile?: LinkedinUserInfo) => void,
  ): void {
    fetch(LINKEDIN_USERINFO_URL, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`userinfo responded with ${response.status}`);
        }

        done(null, (await response.json()) as LinkedinUserInfo);
      })
      .catch((error: Error) =>
        done(new InternalOAuthError('Failed to fetch LinkedIn profile', error)),
      );
  }
}

// Shared with EmployerLinkedinStrategy, which only differs in its callback
// URL and state cookie.
export function linkedinStrategyOptions(
  callbackURL: string,
  stateCookie: COOKIES,
  oauthUrl: string,
) {
  return {
    authorizationURL: LINKEDIN_AUTHENTICATION_URL,
    tokenURL: LINKEDIN_ACCESS_TOKEN_URL,
    clientID: env.LINKEDIN_CLIENT_ID as string,
    clientSecret: env.LINKEDIN_CLIENT_SECRET as string,
    callbackURL,
    scope: ['openid', 'profile', 'email'],
    // LinkedIn expects space-separated scopes (passport-oauth2 defaults to a comma).
    scopeSeparator: ' ',
    store: new OauthStateStore(stateCookie, oauthUrl) as unknown as StateStore,
  };
}

export function mapLinkedinProfile(profile: LinkedinUserInfo): OauthProfile {
  const email = profile.email?.toLowerCase() ?? null;

  return {
    providerUserId: profile.sub,
    email,
    emailVerified: profile.email_verified === true,
    firstName: profile.given_name || profile.name || 'User',
    lastName: profile.family_name || null,
    profileUrl: profile.picture ?? null,
  };
}

@Injectable()
export class LinkedinStrategy extends PassportStrategy(
  LinkedinOidcStrategy,
  STRATEGY.LINKEDIN_STRATEGY,
) {
  constructor() {
    super(
      linkedinStrategyOptions(
        env.LINKEDIN_CALLBACK_URL as string,
        COOKIES.LINKEDIN_OAUTH_STATE_COOKIE,
        LINKEDIN_OAUTH_URL,
      ),
    );
  }

  validate(
    _accessToken: string,
    _refreshToken: string,
    profile: LinkedinUserInfo,
  ): OauthProfile {
    return mapLinkedinProfile(profile);
  }
}
