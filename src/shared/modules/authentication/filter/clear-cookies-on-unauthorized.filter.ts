import { ArgumentsHost, Catch, UnauthorizedException } from '@nestjs/common';
import type { Response } from 'express';

import { HttpExceptionFilter } from '@/global-exception.filter';

// Route-scoped filter: when the route fails with 401 (including a 401 thrown
// by its auth guard), run `clearCookies` so the browser drops the auth cookies
// that caused it, then reply exactly like the global HttpExceptionFilter.
//
// @Get('me')
// @StaffAuth()
// @UseFilters(
//   new ClearCookiesOnUnauthorizedFilter((response) =>
//     clearAccessCookie(response, AuthSubjectEnum.STAFF),
//   ),
// )
@Catch(UnauthorizedException)
export class ClearCookiesOnUnauthorizedFilter extends HttpExceptionFilter {
  constructor(private readonly clearCookies: (response: Response) => void) {
    super();
  }

  override catch(exception: UnauthorizedException, host: ArgumentsHost) {
    this.clearCookies(host.switchToHttp().getResponse<Response>());

    super.catch(exception, host);
  }
}
