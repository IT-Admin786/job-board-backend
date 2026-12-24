import { Body, Controller, Get, Post, Req, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';

import { StaffResponseDto } from '@/auth/staffs/dto';
import { StaffEntity } from '@/auth/staffs/entity';
import { AUTH_ROUTE_PREFIX, COOKIES } from '@/shared/constants';
import {
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
} from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';
import {
  ClearAuthCookiesOnUnauthorized,
  CurrentStaff,
  StaffAuth,
} from '@/shared/modules/authentication/decorator';
import {
  AccessTokenResponseDto,
  AuthTokensResponseDto,
  LoginDto,
  RefreshTokenDto,
} from '@/shared/modules/authentication/dto';
import { AuthService } from '@/shared/modules/authentication/service';
import { AuthSubjectEnum } from '@/shared/modules/authentication/type';
import { AuthCookieScopeEnum } from '@/shared/types';
import {
  clearAuthCookies,
  getCookie,
  setAccessCookie,
  setAuthCookies,
} from '@/shared/utils';

@Controller(AUTH_ROUTE_PREFIX.STAFF)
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
  @ClearAuthCookiesOnUnauthorized(
    AuthSubjectEnum.STAFF,
    AuthCookieScopeEnum.ALL,
  )
  @ApiOperation({
    summary:
      'Get a new staff access token using the refresh token (cookie or body); the refresh token is not rotated',
  })
  @ApiSuccessResponse(AccessTokenResponseDto, 'Token refreshed successfully')
  async refresh(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiResponseDto<AccessTokenResponseDto>> {
    const data = await this.authService.staffRefresh(
      this.getRefreshToken(refreshTokenDto, request),
    );

    setAccessCookie(response, AuthSubjectEnum.STAFF, data.accessToken);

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

  // Helpers

  // The body token wins when it is non-empty; an empty one (StringField trims
  // whitespace to '') falls back to the refresh cookie, like a missing one.
  private getRefreshToken(
    refreshTokenDto: RefreshTokenDto,
    request: Request,
  ): string | undefined {
    const { refreshToken } = refreshTokenDto;

    return refreshToken !== undefined && refreshToken !== ''
      ? refreshToken
      : getCookie(request, COOKIES.STAFF_REFRESH_TOKEN_COOKIE);
  }
}
