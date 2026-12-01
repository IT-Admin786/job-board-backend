import { createHash, timingSafeEqual } from 'node:crypto';
import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';

import { METRICS_TOKEN } from '@/shared/constants';

// Lets a request through only if it sends "Authorization: Bearer <token>"
// with the configured METRICS_TOKEN.
//
// An IP check (allow 127.0.0.1) would not protect anything here: behind nginx
// every request reaches the app from 127.0.0.1.
@Injectable()
export class MetricsTokenGuard implements CanActivate {
  constructor(
    @Inject(METRICS_TOKEN) private readonly token: string | undefined,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    // Metrics are off: act as if the endpoint did not exist.
    if (!this.token) {
      throw new NotFoundException();
    }

    const request = context.switchToHttp().getRequest<Request>();
    const [scheme, credentials] = (request.headers.authorization ?? '').split(
      ' ',
    );

    if (
      scheme.toLowerCase() !== 'bearer' ||
      !credentials ||
      !this.matches(credentials)
    ) {
      throw new UnauthorizedException();
    }

    return true;
  }

  // Compares hashes in constant time, so response timing does not reveal how
  // much of a guessed token was right (and lengths never need to match).
  private matches(credentials: string): boolean {
    const expected = createHash('sha256')
      .update(this.token ?? '')
      .digest();
    const received = createHash('sha256').update(credentials).digest();

    return timingSafeEqual(expected, received);
  }
}
