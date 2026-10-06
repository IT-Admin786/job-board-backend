import { Body, Controller, Get, Post, Req, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';

import { StaffResponseDto } from '@/auth/staffs/dto';
import { StaffEntity } from '@/auth/staffs/entity';
import {
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
} from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';
import { STAFF_REFRESH_TOKEN_COOKIE } from '@/shared/modules/authentication/constants';
import {
  CurrentStaff,
  StaffAuth,
} from '@/shared/modules/authentication/decorator';
import {
  AuthTokensResponseDto,
  LoginDto,
  RefreshTokenDto,
} from '@/shared/modules/authentication/dto';
import { AuthService } from '@/shared/modules/authentication/service';
import { AuthSubjectEnum } from '@/shared/modules/authentication/type';
import {
  clearAuthCookies,
  getCookie,
  setAuthCookies,
} from '@/shared/modules/authentication/utils';

@Controller('auth/staff')
@ApiTags('Staff Auth')
export class StaffAuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @ApiOperation({ summary: 'Log in as a staff member' })
  @ApiSuccessResponse(AuthTokensResponseDto, 'Logged in successfully')
  async login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiResponseDto<AuthTokensResponseDto>> {
    const data = await this.authService.staffLogin(loginDto);

    setAuthCookies(response, AuthSubjectEnum.STAFF, data);

    return {
      success: true,
      message: 'Logged in successfully',
      data,
    };
  }

  @Post('refresh')
  @ApiOperation({
    summary: 'Get new staff tokens using a refresh token (cookie or body)',
  })
  @ApiSuccessResponse(AuthTokensResponseDto, 'Token refreshed successfully')
  async refresh(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiResponseDto<AuthTokensResponseDto>> {
    const data = await this.authService.staffRefresh(
      refreshTokenDto.refreshToken ||
        getCookie(request, STAFF_REFRESH_TOKEN_COOKIE),
    );

    setAuthCookies(response, AuthSubjectEnum.STAFF, data);

    return {
      success: true,
      message: 'Token refreshed successfully',
      data,
    };
  }

  @Post('logout')
  @ApiOperation({ summary: 'Log out (clears the staff auth cookies)' })
  @ApiSuccessResponseNoData('Logged out successfully')
  logout(@Res({ passthrough: true }) response: Response): ApiResponseDto {
    clearAuthCookies(response, AuthSubjectEnum.STAFF);

    return {
      success: true,
      message: 'Logged out successfully',
    };
  }

  @Get('me')
  @StaffAuth()
  @ApiOperation({ summary: 'Get the authenticated staff member' })
  @ApiSuccessResponse(StaffResponseDto, 'Staff verified successfully')
  me(@CurrentStaff() staff: StaffEntity): ApiResponseDto<StaffEntity> {
    return {
      success: true,
      message: 'Staff verified successfully',
      data: staff,
    };
  }
}
