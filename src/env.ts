import { createEnv } from '@t3-oss/env-core';
import { config } from 'dotenv';
import z from 'zod';

import {
  FileUploadProviderEnum,
  LogLevelEnum,
  MailDriverEnum,
} from '@/shared/types';

config({ quiet: true });

const stringSchema = z.string().trim();

export const serverSchema = {
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  API_VERSION: stringSchema.min(1).default('v1'),

  DB_HOST: stringSchema.min(1, 'DB_HOST is required'),
  DB_PORT: z.coerce.number().int().positive().default(5432),
  DB_USERNAME: stringSchema.min(1, 'DB_USERNAME is required'),
  DB_PASSWORD: stringSchema.min(1, 'DB_PASSWORD is required'),
  DB_DATABASE: stringSchema.min(1, 'DB_DATABASE is required'),

  FILE_UPLOAD_PROVIDER: z
    .enum(FileUploadProviderEnum)
    .default(FileUploadProviderEnum.LOCAL),
  FILE_UPLOAD_MAX_SIZE: z.coerce
    .number()
    .int()
    .positive()
    .default(5 * 1024 * 1024), // 5 MB
  FILE_UPLOAD_MAX_FILES: z.coerce.number().int().positive().default(5),
  FILE_UPLOAD_ALLOWED_MIME_TYPES: z
    .string()
    .default(
      'image/jpeg,image/png,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    )
    .transform((value) => value.split(',').map((type) => type.trim())),

  // Only required when FILE_UPLOAD_PROVIDER=local - LocalStorageProvider
  // asserts these are set at startup instead of forcing them on every environment.
  FILE_UPLOAD_LOCAL_PATH: stringSchema.optional().default('./uploads'),
  FILE_UPLOAD_LOCAL_BASE_URL: z
    .url()
    .optional()
    .default('https://localhost:3000'),

  // Only required when FILE_UPLOAD_PROVIDER=cloudinary - CloudinaryStorageProvider
  // asserts these are set at startup instead of forcing them on every environment.
  CLOUDINARY_CLOUD_NAME: stringSchema.optional(),
  CLOUDINARY_API_KEY: stringSchema.optional(),
  CLOUDINARY_API_SECRET: stringSchema.optional(),

  LOCATION_IQ_ACCESS_TOKEN: stringSchema,
  LOCATION_IQ_BASE_API_URL: z.url().trim(),
  LOCATION_IQ_STATIC_MAP_URL: z.url().trim(),

  ALLOWED_ORIGINS: z
    .string()
    .optional()
    .transform((value) => value?.split(',').map((env) => env.trim())),

  // Self-hosted Affinda Resume Parser (Docker) — never the Affinda cloud
  // API. Licensing (AFFINDA_LICENSE_TOKEN) belongs to the parser container
  // at startup; this app never sends a token/Authorization header to it.
  // Point this at the container: http://localhost:8080 when NestJS runs on
  // the host, or http://<compose-service-name>:8080 (e.g.
  // http://affinda-parser:8080) when NestJS itself runs inside the same
  // Docker Compose network — see docker-compose.yml.
  AFFINDA_RESUME_PARSER_URL: z.url().trim().default('http://localhost:8080'),
  AFFINDA_RESUME_PARSER_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(60000),

  // Web portal blog cache revalidation. Optional — revalidation is skipped
  // (with a startup warning) unless both are set. The access key must match
  // the portal's REVALIDATE_SECRET.
  WEB_PORTAL_API_BASE_URL: z.url().optional(),
  WEB_PORTAL_API_ACCESS_KEY: stringSchema.min(32).optional(),

  // Staff + contact auth (JWT)
  JWT_ACCESS_SECRET: z
    .string()
    .min(
      32,
      'JWT_ACCESS_SECRET is required and must be at least 32 characters',
    ),
  JWT_REFRESH_SECRET: z
    .string()
    .min(
      32,
      'JWT_REFRESH_SECRET is required and must be at least 32 characters',
    ),

  JWT_ACCESS_EXPIRES_IN: z.coerce.number().int().positive().default(900), // 15 minutes
  JWT_REFRESH_EXPIRES_IN: z.coerce.number().int().positive().default(604800), // 7 days

  // Candidate email verification links. Optional so existing environments
  // still boot; while either is unset no verification link can be sent or
  // verified (AuthService logs it and answers 500).
  // Signs the link token - must differ from the JWT access/refresh secrets.
  EMAIL_VERIFICATION_SECRET: z
    .string()
    .min(32, 'EMAIL_VERIFICATION_SECRET must be at least 32 characters')
    .optional(),
  // Frontend page the link opens; it gets ?token= and posts it to
  // auth/contact/verify-email.
  CANDIDATE_VERIFY_EMAIL_URL: z.url().optional(),

  // Candidate password reset links. Optional like the verification link
  // settings above; while either is unset no reset link can be sent or used.
  // Signs the link token - must differ from every other secret.
  PASSWORD_RESET_SECRET: z
    .string()
    .min(32, 'PASSWORD_RESET_SECRET must be at least 32 characters')
    .optional(),
  // Frontend page the link opens; it gets ?token= and posts it with the new
  // password to auth/contact/reset-password.
  CANDIDATE_RESET_PASSWORD_URL: z.url().optional(),

  COOKIE_DOMAIN: z.string().default('localhost'),

  // Google OAuth (contacts only). Optional — the Google strategy and its
  // routes are only enabled when all three are set.
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_CALLBACK_URL: z.url().optional(),

  // Frontend page the Google callback redirects to after setting the auth
  // cookies. When unset, the callback responds with JSON instead.
  GOOGLE_SUCCESS_REDIRECT_URL: z.url().optional(),

  // LinkedIn OAuth — "Sign In with LinkedIn using OpenID Connect" (contacts
  // only). Optional — same rules as the Google ones above.
  LINKEDIN_CLIENT_ID: z.string().optional(),
  LINKEDIN_CLIENT_SECRET: z.string().optional(),
  LINKEDIN_CALLBACK_URL: z.url().optional(),
  LINKEDIN_SUCCESS_REDIRECT_URL: z.url().optional(),

  // Email. Missing/blank MAIL_DRIVER falls back to nodemailer, and "smtp" is
  // accepted as an alias for it. Matching is case-insensitive.
  MAIL_DRIVER: z.preprocess(
    (value) => {
      const driver =
        typeof value === 'string' ? value.trim().toLowerCase() : value;

      if (driver === '') {
        return undefined;
      }

      return driver === 'smtp' ? MailDriverEnum.NODEMAILER : driver;
    },
    z
      .enum(MailDriverEnum, {
        error: `MAIL_DRIVER must be one of: ${Object.values(MailDriverEnum).join(', ')}, smtp`,
      })
      .default(MailDriverEnum.NODEMAILER),
  ),
  MAIL_FROM_ADDRESS: z.email().trim().optional(),
  MAIL_FROM_NAME: stringSchema.optional(),

  // Only required when MAIL_DRIVER=nodemailer - NodemailerMailProvider
  // asserts these are set at startup instead of forcing them on every environment.
  SMTP_HOST: stringSchema.optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  // true for port 465 (implicit TLS), false for STARTTLS on 587/25.
  SMTP_SECURE: z
    .preprocess(
      (value) => (typeof value === 'string' ? value.toLowerCase() : value),
      z.enum(['true', 'false']),
    )
    .default('false')
    .transform((value) => value === 'true'),
  SMTP_USER: stringSchema.optional(),
  SMTP_PASSWORD: z.string().optional(),

  // Only required when MAIL_DRIVER=sendgrid / MAIL_DRIVER=brevo respectively.
  SENDGRID_API_KEY: stringSchema.optional(),
  BREVO_API_KEY: stringSchema.optional(),
  // HTTP send endpoints for the API-based drivers. Defaults are the providers'
  // production endpoints; override to point at a sandbox or mock server.
  SENDGRID_API_URL: z.url().default('https://api.sendgrid.com/v3/mail/send'),
  BREVO_API_URL: z.url().default('https://api.brevo.com/v3/smtp/email'),
  // Employer sign-in through the same Google / LinkedIn apps. Each callback
  // URL must also be registered as a redirect URL in the provider's console.
  // Optional — employer OAuth is only enabled when the provider's client id
  // and secret above and its callback URL here are set.
  EMPLOYER_GOOGLE_CALLBACK_URL: z.url().optional(),
  EMPLOYER_GOOGLE_SUCCESS_REDIRECT_URL: z.url().optional(),
  EMPLOYER_LINKEDIN_CALLBACK_URL: z.url().optional(),
  EMPLOYER_LINKEDIN_SUCCESS_REDIRECT_URL: z.url().optional(),

  // Logging (pino) - see src/shared/modules/logging
  SERVICE_NAME: stringSchema.min(1).default('job-board-api'),
  LOG_LEVEL: z.enum(LogLevelEnum).default(LogLevelEnum.DEBUG),
  LOG_DIR: stringSchema.min(1).default('./logs'),

  // Metrics (Prometheus) - see src/shared/modules/metrics. GET /metrics only
  // answers requests sending "Authorization: Bearer <METRICS_TOKEN>". Unset
  // means metrics are off and /metrics answers 404.
  METRICS_TOKEN: stringSchema.min(32).optional(),

  // Redis - backs the BullMQ queues (see src/shared/modules/queue).
  REDIS_HOST: stringSchema.min(1).default('localhost'),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_PASSWORD: stringSchema.optional(),
  REDIS_DB: z.coerce.number().int().min(0).default(0),
};

export const env = createEnv({
  server: serverSchema,

  /**
   * The prefix that client-side variables must have. This is enforced both at
   * a type-level and at runtime.
   */
  clientPrefix: 'PUBLIC_',

  client: {},

  /**
   * What object holds the environment variables at runtime. This is usually
   * `process.env` or `import.meta.env`.
   */
  runtimeEnv: process.env,

  /**
   * By default, this library will feed the environment variables directly to
   * the Zod validator.
   *
   * This means that if you have an empty string for a value that is supposed
   * to be a number (e.g. `PORT=` in a ".env" file), Zod will incorrectly flag
   * it as a type mismatch violation. Additionally, if you have an empty string
   * for a value that is supposed to be a string with a default value (e.g.
   * `DOMAIN=` in an ".env" file), the default value will never be applied.
   *
   * In order to solve these issues, we recommend that all new projects
   * explicitly specify this option as true.
   */
  emptyStringAsUndefined: true,
});
