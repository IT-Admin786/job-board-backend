import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import argon2 from 'argon2';

import { StaffEntity } from '@/auth/staffs/entity';
import { StaffsService } from '@/auth/staffs/service';
import { AdminAuthService } from './admin-auth.service';

describe('AdminAuthService', () => {
  let service: AdminAuthService;
  let staffsService: { findOneByEmailForAuth: jest.Mock };
  let jwtService: { signAsync: jest.Mock };

  const loginDto = {
    email: 'admin@everyspecialchild.com',
    password: 'S3curePass!',
  };

  const buildStaff = (overrides: Partial<StaffEntity> = {}): StaffEntity =>
    ({
      staffId: 'staff-id-1',
      email: loginDto.email,
      passwordHash: 'hashed-password',
      deactivatedAt: null,
      staffRole: { name: 'admin' },
      ...overrides,
    }) as StaffEntity;

  beforeEach(async () => {
    staffsService = { findOneByEmailForAuth: jest.fn() };
    jwtService = { signAsync: jest.fn().mockResolvedValue('signed-jwt') };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminAuthService,
        { provide: StaffsService, useValue: staffsService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AdminAuthService>(AdminAuthService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('returns an admin JWT for a valid, active admin', async () => {
    staffsService.findOneByEmailForAuth.mockResolvedValue(buildStaff());
    jest.spyOn(argon2, 'verify').mockResolvedValue(true);

    const result = await service.login(loginDto);

    expect(result).toEqual({ accessToken: 'signed-jwt' });
    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: 'staff-id-1',
      role: 'admin',
    });
  });

  it('rejects an unknown email', async () => {
    staffsService.findOneByEmailForAuth.mockResolvedValue(null);

    await expect(service.login(loginDto)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects a wrong password', async () => {
    staffsService.findOneByEmailForAuth.mockResolvedValue(buildStaff());
    jest.spyOn(argon2, 'verify').mockResolvedValue(false);

    await expect(service.login(loginDto)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects a deactivated admin', async () => {
    staffsService.findOneByEmailForAuth.mockResolvedValue(
      buildStaff({ deactivatedAt: new Date() }),
    );
    jest.spyOn(argon2, 'verify').mockResolvedValue(true);

    await expect(service.login(loginDto)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects an active, valid staff member who is not an admin', async () => {
    staffsService.findOneByEmailForAuth.mockResolvedValue(
      buildStaff({
        staffRole: { name: 'recruiter' } as StaffEntity['staffRole'],
      }),
    );
    jest.spyOn(argon2, 'verify').mockResolvedValue(true);

    await expect(service.login(loginDto)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
