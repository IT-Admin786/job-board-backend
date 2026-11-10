import { UseFilters } from '@nestjs/common';

import { ClearCookiesOnUnauthorizedFilter } from '@/shared/modules/authentication/filter';
import { AuthSubjectEnum } from '@/shared/modules/authentication/type';
import { AuthCookieScopeEnum } from '@/shared/types';
import { clearAccessCookie, clearAuthCookies } from '@/shared/utils';

// When the route fails with 401 (including a 401 from its auth guard), clears
// the given subjects' auth cookies: only the access cookie, or access and
// refresh. Registered as an exception filter because a failing guard skips
// interceptors and the handler — only filters still run.
//
// @Get('me')
// @ClearAuthCookiesOnUnauthorized(AuthSubjectEnum.STAFF, AuthCookieScopeEnum.ACCESS)
// @StaffAuth()
export function ClearAuthCookiesOnUnauthorized(
  subjects: AuthSubjectEnum | AuthSubjectEnum[],
  scope: AuthCookieScopeEnum,
) {
  const subjectList = Array.isArray(subjects) ? subjects : [subjects];
  const clearCookies =
    scope === AuthCookieScopeEnum.ACCESS ? clearAccessCookie : clearAuthCookies;

  return UseFilters(
    new ClearCookiesOnUnauthorizedFilter((response) => {
      subjectList.forEach((subject) => clearCookies(response, subject));
    }),
  );
}
