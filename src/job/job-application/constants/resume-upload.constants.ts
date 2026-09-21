import { env } from '@/env';

export const RESUME_MAX_FILE_SIZE_BYTES =
  env.RESUME_MAX_FILE_SIZE_MB * 1024 * 1024;
