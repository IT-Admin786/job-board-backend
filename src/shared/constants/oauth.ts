import { env } from '@/env';

// GoogleStrategy is registered  or not
export const IS_GOOGLE_OAUTH_ENABLED = Boolean(
  env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_CALLBACK_URL,
);

// LinkedinStrategy is registered or not
export const IS_LINKEDIN_OAUTH_ENABLED = Boolean(
  env.LINKEDIN_CLIENT_ID &&
  env.LINKEDIN_CLIENT_SECRET &&
  env.LINKEDIN_CALLBACK_URL,
);

// Employer sign-in reuses the same provider apps, with its own callback URL.
export const IS_EMPLOYER_GOOGLE_OAUTH_ENABLED = Boolean(
  env.GOOGLE_CLIENT_ID &&
  env.GOOGLE_CLIENT_SECRET &&
  env.EMPLOYER_GOOGLE_CALLBACK_URL,
);

export const IS_EMPLOYER_LINKEDIN_OAUTH_ENABLED = Boolean(
  env.LINKEDIN_CLIENT_ID &&
  env.LINKEDIN_CLIENT_SECRET &&
  env.EMPLOYER_LINKEDIN_CALLBACK_URL,
);
