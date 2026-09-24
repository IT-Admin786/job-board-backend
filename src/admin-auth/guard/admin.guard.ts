import {
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { ADMIN_STAFF_ROLE_NAME } from '@/admin-auth/types';
import { StaffEntity } from '@/auth/staffs/entity';
import { StaffsService } from '@/auth/staffs/service';
import { JwtAuthGuard, RequestWithJwtPayload } from './jwt-auth.guard';

export interface RequestWithAdmin extends RequestWithJwtPayload {
  admin?: StaffEntity;
}

// Wraps JwtAuthGuard: after the token itself is validated, re-fetches the
// staff record from the DB (never trusts the JWT's `role` claim) and
// rejects unless the staff is still active and still has the admin role.
// This is what makes deactivating a staff member or changing their role
// take effect immediately, even against an already-issued, still-unexpired
// token.
@Injectable()
export class AdminGuard extends JwtAuthGuard {
  constructor(
    jwtService: JwtService,
    private readonly staffsService: StaffsService,
  ) {
    super(jwtService);
  }

  override async canActivate(context: ExecutionContext): Promise<boolean> {
    await super.canActivate(context);

    const request = context.switchToHttp().getRequest<RequestWithAdmin>();
    const payload = request.user;

    if (!payload) {
      throw new UnauthorizedException('Authentication token is missing');
    }

    const staff = await this.staffsService.findOneByIdForAuth(payload.sub);

    if (!staff || staff.deactivatedAt !== null) {
      throw new UnauthorizedException(
        'Invalid or expired authentication token',
      );
    }

    if (staff.staffRole.name.toLowerCase() !== ADMIN_STAFF_ROLE_NAME) {
      throw new ForbiddenException(
        'You do not have permission to access this resource',
      );
    }

    request.admin = staff;

    return true;
  }
}
