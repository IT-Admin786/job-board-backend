import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-google-oauth20';

import { env } from '@/env';
import { COOKIES, STRATEGY } from '@/shared/constants';
import { OauthProfile } from '@/shared/modules/authentication/type';
import { googleStrategyOptions, mapGoogleProfile } from './google.strategy';

const EMPLOYER_GOOGLE_OAUTH_URL = `/api/${env.API_VERSION}/auth/employer/google`;

// Same Google app as GoogleStrategy, with the employer callback URL.
@Injectable()
export class EmployerGoogleStrategy extends PassportStrategy(
  Strategy,
  STRATEGY.EMPLOYER_GOOGLE_STRATEGY,
) {
  constructor() {
    super(
      googleStrategyOptions(
        env.EMPLOYER_GOOGLE_CALLBACK_URL as string,
        COOKIES.EMPLOYER_GOOGLE_OAUTH_STATE_COOKIE,
        EMPLOYER_GOOGLE_OAUTH_URL,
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
