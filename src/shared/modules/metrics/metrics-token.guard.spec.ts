import { createMock } from '@golevelup/ts-jest';
import {
  ExecutionContext,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { env } from '@/env';
import { MetricsTokenGuard } from './metrics-token.guard';

// A plain copy of env, so each test can set METRICS_TOKEN.
jest.mock('@/env', () => {
  const actual = jest.requireActual<typeof import('@/env')>('@/env');

  return { env: { ...actual.env } };
});

const TOKEN =
  'a3f1c9e07b5d2486f0e1a9c7b3d5e2f4a6c8e0b2d4f6a8c0e2b4d6f8a0c2e4f6';

// An execution context whose HTTP request has the given Authorization header.
const contextWith = (authorization?: string) =>
  createMock<ExecutionContext>({
    switchToHttp: () => ({
      getRequest: () => ({ headers: { authorization } }),
    }),
  });

describe('MetricsTokenGuard', () => {
  const guard = new MetricsTokenGuard();

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('when METRICS_TOKEN is set', () => {
    beforeEach(() => {
      jest.replaceProperty(env, 'METRICS_TOKEN', TOKEN);
    });

    it('allows a request with the right bearer token', () => {
      expect(guard.canActivate(contextWith(`Bearer ${TOKEN}`))).toBe(true);
    });

    it('rejects a request without an Authorization header', () => {
      expect(() => guard.canActivate(contextWith())).toThrow(
        UnauthorizedException,
      );
    });

    it('rejects a wrong token', () => {
      expect(() =>
        guard.canActivate(contextWith('Bearer wrong-token')),
      ).toThrow(UnauthorizedException);
    });

    it('rejects the right token under another scheme', () => {
      expect(() => guard.canActivate(contextWith(`Basic ${TOKEN}`))).toThrow(
        UnauthorizedException,
      );
    });

    it('rejects "Bearer" without a token', () => {
      expect(() => guard.canActivate(contextWith('Bearer'))).toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('when METRICS_TOKEN is not set', () => {
    beforeEach(() => {
      jest.replaceProperty(env, 'METRICS_TOKEN', undefined);
    });

    it('answers 404, as if the endpoint did not exist', () => {
      expect(() => guard.canActivate(contextWith(`Bearer ${TOKEN}`))).toThrow(
        NotFoundException,
      );
    });
  });
});
