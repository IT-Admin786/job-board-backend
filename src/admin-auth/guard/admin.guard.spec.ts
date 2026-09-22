import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { StaffEntity } from '@/auth/staffs/entity';
import { StaffsService } from '@/auth/staffs/service';
import { AdminGuard } from './admin.guard';

describe('AdminGuard', () => {
  let guard: AdminGuard;
  let jwtService: { verifyAsync: jest.Mock };
  let staffsService: { findOneByIdForAuth: jest.Mock };

  const payload = { sub: 'staff-id-1', role: 'admin' };

  const buildContext = (
    authorization = 'Bearer good-token',
  ): ExecutionContext => {
    const request: {
      headers: Record<string, string>;
      user?: unknown;
      admin?: unknown;
    } = {
      headers: { authorization },
    };

    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;
  };

  const buildStaff = (overrides: Partial<StaffEntity> = {}): StaffEntity =>
    ({
      staffId: 'staff-id-1',
      deactivatedAt: null,
      staffRole: { name: 'admin' },
      ...overrides,
    }) as StaffEntity;

  beforeEach(() => {
    jwtService = { verifyAsync: jest.fn().mockResolvedValue(payload) };
    staffsService = { findOneByIdForAuth: jest.fn() };
    guard = new AdminGuard(
      jwtService as unknown as JwtService,
      staffsService as unknown as StaffsService,
    );
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  it('allows an active admin with a valid token', async () => {
    staffsService.findOneByIdForAuth.mockResolvedValue(buildStaff());
    const context = buildContext();

    const result = await guard.canActivate(context);

    expect(result).toBe(true);
    expect(
      context.switchToHttp().getRequest<{ admin?: unknown }>().admin,
    ).toMatchObject({
      staffId: 'staff-id-1',
    });
  });

  it('rejects when the token is invalid/expired', async () => {
    jwtService.verifyAsync.mockRejectedValue(new Error('jwt expired'));

    await expect(guard.canActivate(buildContext())).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects a valid token for a deactivated staff member', async () => {
    staffsService.findOneByIdForAuth.mockResolvedValue(
      buildStaff({ deactivatedAt: new Date() }),
    );

    await expect(guard.canActivate(buildContext())).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects a valid token for a staff member who is not an admin', async () => {
    staffsService.findOneByIdForAuth.mockResolvedValue(
      buildStaff({
        staffRole: { name: 'recruiter' } as StaffEntity['staffRole'],
      }),
    );

    await expect(guard.canActivate(buildContext())).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
