import { env } from '@/env';
import { AuthSubjectEnum } from '@/shared/modules/authentication/type';

// Access token lifetime in seconds. Staff (admin portal) sessions last longer
// than contact sessions, so each subject has its own setting.
export function getAccessTokenExpiresIn(subject: AuthSubjectEnum): number {
  return subject === AuthSubjectEnum.STAFF
    ? env.STAFF_JWT_ACCESS_EXPIRES_IN
    : env.JWT_ACCESS_EXPIRES_IN;
}
