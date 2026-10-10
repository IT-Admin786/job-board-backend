import { Body, Controller, Get, Post, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import {
  AdminLoginDto,
  AdminLoginResponseDto,
  AdminMeResponseDto,
} from '@/admin-auth/dto';
import { AdminAuthService } from '@/admin-auth/service';
import { ADMIN_AUTH_COOKIE_NAME } from '@/admin-auth/types';
import { StaffEntity } from '@/auth/staffs/entity';
import { env } from '@/env';
import { ApiSuccessResponse } from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';
import {
  CurrentStaff,
  StaffAuth,
} from '@/shared/modules/authentication/decorator';

@Controller('admin/auth')
@ApiTags('Admin Auth')
export class AdminAuthController {
  constructor(private readonly adminAuthService: AdminAuthService) {}

  @Post('login')
  @ApiOperation({
    summary: 'Log in as an admin and receive an admin JWT',
  })
  @ApiSuccessResponse(AdminLoginResponseDto, 'Logged in successfully')
  async login(
    @Body() adminLoginDto: AdminLoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiResponseDto<AdminLoginResponseDto>> {
    const data = await this.adminAuthService.login(adminLoginDto);

    response.cookie(ADMIN_AUTH_COOKIE_NAME, data.accessToken, {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
      path: '/',
      maxAge: env.ADMIN_JWT_EXPIRES_IN * 1000,
    });

    return {
      success: true,
      message: 'Logged in successfully',
      data,
    };
  }

  @Get('me')
  @StaffAuth()
  @ApiOperation({
    summary: 'Verify the current admin JWT',
  })
  @ApiSuccessResponse(AdminMeResponseDto, 'Admin verified successfully')
  me(@CurrentStaff() admin: StaffEntity): ApiResponseDto<AdminMeResponseDto> {
    const data = this.adminAuthService.getMe(admin);

    return {
      success: true,
      message: 'Admin verified successfully',
      data,
    };
  }
}
