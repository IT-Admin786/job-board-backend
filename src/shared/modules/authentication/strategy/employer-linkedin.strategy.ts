import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';

import { env } from '@/env';
import { COOKIES, STRATEGY } from '@/shared/constants';
import {
  LinkedinUserInfo,
  OauthProfile,
} from '@/shared/modules/authentication/type';
import {
  LinkedinOidcStrategy,
  linkedinStrategyOptions,
  mapLinkedinProfile,
} from './linkedin.strategy';

const EMPLOYER_LINKEDIN_OAUTH_URL = `/api/${env.API_VERSION}/auth/employer/linkedin`;

// Same LinkedIn app as LinkedinStrategy, with the employer callback URL.
@Injectable()
export class EmployerLinkedinStrategy extends PassportStrategy(
  LinkedinOidcStrategy,
  STRATEGY.EMPLOYER_LINKEDIN_STRATEGY,
) {
  constructor() {
    super(
      linkedinStrategyOptions(
        env.EMPLOYER_LINKEDIN_CALLBACK_URL as string,
        COOKIES.EMPLOYER_LINKEDIN_OAUTH_STATE_COOKIE,
        EMPLOYER_LINKEDIN_OAUTH_URL,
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
