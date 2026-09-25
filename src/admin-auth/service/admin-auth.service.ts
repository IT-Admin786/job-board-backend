import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import argon2 from 'argon2';

import {
  AdminLoginDto,
  AdminLoginResponseDto,
  AdminMeResponseDto,
} from '@/admin-auth/dto';
import { ADMIN_STAFF_ROLE_NAME, AdminJwtPayload } from '@/admin-auth/types';
import { StaffEntity } from '@/auth/staffs/entity';
import { StaffsService } from '@/auth/staffs/service';

@Injectable()
export class AdminAuthService {
  constructor(
    private readonly staffsService: StaffsService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: AdminLoginDto): Promise<AdminLoginResponseDto> {
    const staff = await this.staffsService.findOneByEmailForAuth(dto.email);

    if (!staff) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await argon2.verify(
      staff.passwordHash,
      dto.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (staff.deactivatedAt !== null) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (staff.staffRole.name.toLowerCase() !== ADMIN_STAFF_ROLE_NAME) {
      throw new ForbiddenException(
        'You do not have permission to access the admin panel',
      );
    }

    const payload: AdminJwtPayload = {
      sub: staff.staffId,
      role: staff.staffRole.name,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return { accessToken };
  }

  // `admin` is the staff already loaded and validated by AdminGuard, so no
  // extra DB lookup is needed. Fields are picked explicitly so nothing
  // sensitive (or the full staffRole relation) leaks into the response.
  getMe(admin: StaffEntity): AdminMeResponseDto {
    return {
      authorized: true,
      user: {
        staffId: admin.staffId,
        firstName: admin.firstName,
        lastName: admin.lastName,
        email: admin.email,
        profileUrl: admin.profileUrl,
        role: admin.staffRole.name,
      },
    };
  }
}
