import { createEnv } from '@t3-oss/env-core';
import { config } from 'dotenv';
import z from 'zod';

import { FileUploadProviderEnum } from '@/shared/types';

config({ quiet: true });

export const serverSchema = {
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  API_VERSION: z.string().min(1).default('v1'),

  DB_HOST: z.string().min(1, 'DB_HOST is required'),
  DB_PORT: z.coerce.number().int().positive().default(5432),
  DB_USERNAME: z.string().min(1, 'DB_USERNAME is required'),
  DB_PASSWORD: z.string().min(1, 'DB_PASSWORD is required'),
  DB_DATABASE: z.string().min(1, 'DB_DATABASE is required'),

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
    .default('image/jpeg,image/png,application/pdf')
    .transform((value) => value.split(',').map((type) => type.trim())),

  // Only required when FILE_UPLOAD_PROVIDER=local - LocalStorageProvider
  // asserts these are set at startup instead of forcing them on every environment.
  FILE_UPLOAD_LOCAL_PATH: z.string().optional().default('./uploads'),
  FILE_UPLOAD_LOCAL_BASE_URL: z
    .url()
    .optional()
    .default('https://localhost:3000'),

  // Only required when FILE_UPLOAD_PROVIDER=cloudinary - CloudinaryStorageProvider
  // asserts these are set at startup instead of forcing them on every environment.
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),

  ALLOWED_ORIGINS: z
    .string()
    .optional()
    .transform((value) => value?.split(',').map((env) => env.trim())),

  RESUME_MALWARE_SCAN_REQUIRED: z
    .enum(['true', 'false'])
    .optional()
    .default('false')
    .transform((value) => value === 'true'),

  RESUME_MAX_FILE_SIZE_MB: z.coerce.number().positive().default(10),

  // Directory (relative to the process cwd, or absolute) where uploaded
  // resumes are stored. See ResumeStorageService.
  RESUME_STORAGE_DIR: z.string().min(1).default('uploads/resumes'),

  // Upper bound on how many times a single resume's Affinda parse may be
  // retried (initial attempt + reparse calls) — see ResumeService.
  RESUME_PARSE_MAX_ATTEMPTS: z.coerce.number().int().positive().default(3),

  // Self-hosted Affinda Resume Parser (Docker) — never the Affinda cloud
  // API. Licensing (AFFINDA_LICENSE_TOKEN) belongs to the parser container
  // at startup; this app never sends a token/Authorization header to it.
  // Point this at the container: http://localhost:8080 when NestJS runs on
  // the host, or http://<compose-service-name>:8080 (e.g.
  // http://affinda-parser:8080) when NestJS itself runs inside the same
  // Docker Compose network — see docker-compose.yml.
  AFFINDA_RESUME_PARSER_URL: z.string().url().default('http://localhost:8080'),
  AFFINDA_RESUME_PARSER_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(60000),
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
