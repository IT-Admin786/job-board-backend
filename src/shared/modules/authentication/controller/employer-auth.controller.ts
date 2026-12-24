import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';

import { ContactResponseDto } from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import { env } from '@/env';
import { AUTH_ROUTE_PREFIX, COOKIES } from '@/shared/constants';
import {
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
} from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';
import {
  ClearAuthCookiesOnUnauthorized,
  CurrentContact,
  EmployerAuth,
  EmployerGoogleOauthCallback,
  EmployerLinkedinOauthCallback,
} from '@/shared/modules/authentication/decorator';
import {
  AccessTokenResponseDto,
  AuthTokensResponseDto,
  EmailLoginDto,
  LoginDto,
  RefreshTokenDto,
  VerifyEmailLoginDto,
} from '@/shared/modules/authentication/dto';
import {
  EmployerGoogleAuthGuard,
  EmployerLinkedinAuthGuard,
} from '@/shared/modules/authentication/guard';
import { AuthService } from '@/shared/modules/authentication/service';
import {
  AuthSubjectEnum,
  OauthProfile,
} from '@/shared/modules/authentication/type';
import { AuthCookieScopeEnum, OauthProviderEnum } from '@/shared/types';
import {
  clearAuthCookies,
  getCookie,
  setAccessCookie,
  setAuthCookies,
} from '@/shared/utils';

// Same as ContactAuthController, for contacts with the employer role. Issues
// employer tokens (employer_* cookies), which only @EmployerAuth() routes
// accept.
@Controller(AUTH_ROUTE_PREFIX.EMPLOYER)
@ApiTags('Employer Auth')
export class EmployerAuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('email-login')
  @ApiOperation({ summary: 'Log in as an employer with work email' })
  @ApiSuccessResponseNoData('Otp sent to email, please verify')
  async emailLogin(@Body() loginDto: EmailLoginDto): Promise<ApiResponseDto> {
    await this.authService.employerEmailLogin(loginDto);

    return {
      success: true,
      message: 'If email exists, an otp has been sent to it, please verify',
    };
  }

  @Post('resend-email-login-otp')
  @ApiOperation({
    summary: 'Resend the employer email login otp (at most once per minute)',
  })
  @ApiSuccessResponseNoData('Otp sent to email, please verify')
  async resendEmailLoginOtp(
    @Body() loginDto: EmailLoginDto,
  ): Promise<ApiResponseDto> {
    await this.authService.employerResendEmailLoginOtp(loginDto);

    return {
      success: true,
      message: 'Otp sent to email, please verify',
    };
  }

  @Post('verify-email-login')
  @ApiOperation({ summary: 'Verify email login' })
  @ApiSuccessResponse(AuthTokensResponseDto, 'Logged in successfully')
  async verifyEmailLogin(
    @Body() verifyEmailLoginDto: VerifyEmailLoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiResponseDto<AuthTokensResponseDto>> {
    const data =
      await this.authService.verifyEmailLoginOtp(verifyEmailLoginDto);

    setAuthCookies(response, AuthSubjectEnum.EMPLOYER, data);

    return {
      success: true,
      message: 'Logged in successfully',
      data,
    };
  }

  @Post('login')
  @ApiOperation({ summary: 'Log in as an employer with email and password' })
  @ApiSuccessResponse(AuthTokensResponseDto, 'Logged in successfully')
  async login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiResponseDto<AuthTokensResponseDto>> {
    const data = await this.authService.employerLogin(loginDto);

    setAuthCookies(response, AuthSubjectEnum.EMPLOYER, data);

    return {
      success: true,
      message: 'Logged in successfully',
      data,
    };
  }

  @Post('refresh')
  @ClearAuthCookiesOnUnauthorized(
    AuthSubjectEnum.EMPLOYER,
    AuthCookieScopeEnum.ALL,
  )
  @ApiOperation({
    summary:
      'Get a new employer access token using the refresh token (cookie or body); the refresh token is not rotated',
  })
  @ApiSuccessResponse(AccessTokenResponseDto, 'Token refreshed successfully')
  async refresh(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiResponseDto<AccessTokenResponseDto>> {
    const data = await this.authService.employerRefresh(
      this.getRefreshToken(refreshTokenDto, request),
    );

    setAccessCookie(response, AuthSubjectEnum.EMPLOYER, data.accessToken);

    return {
      success: true,
      message: 'Token refreshed successfully',
      data,
    };
  }

  @Post('logout')
  @ApiOperation({
    summary: 'Log out: revoke the session and clear the employer auth cookies',
  })
  @ApiSuccessResponseNoData('Logged out successfully')
  async logout(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiResponseDto> {
    // Clear the cookies even if revoking the session fails, so the browser
    // is never left holding tokens after a logout.
    try {
      await this.authService.employerLogout(
        this.getRefreshToken(refreshTokenDto, request),
      );
    } finally {
      clearAuthCookies(response, AuthSubjectEnum.EMPLOYER);
    }

    return {
      success: true,
      message: 'Logged out successfully',
    };
  }

  @Get('me')
  @EmployerAuth()
  @ApiOperation({ summary: 'Get the authenticated employer' })
  @ApiSuccessResponse(ContactResponseDto, 'Employer verified successfully')
  me(@CurrentContact() contact: ContactEntity): ApiResponseDto<ContactEntity> {
    return {
      success: true,
      message: 'Employer verified successfully',
      data: contact,
    };
  }

  // Browser navigates here; EmployerGoogleAuthGuard redirects to Google's
  // consent screen.
  @Get('google')
  @UseGuards(EmployerGoogleAuthGuard)
  @ApiOperation({ summary: 'Start employer Google sign-in (browser redirect)' })
  google(): void {}

  @Get('google/callback')
  @EmployerGoogleOauthCallback()
  googleCallback(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiResponseDto<AuthTokensResponseDto> | void> {
    return this.handleOauthCallback(
      OauthProviderEnum.GOOGLE,
      env.EMPLOYER_GOOGLE_SUCCESS_REDIRECT_URL,
      request,
      response,
    );
  }

  // Same as google/google/callback, for LinkedIn.
  @Get('linkedin')
  @UseGuards(EmployerLinkedinAuthGuard)
  @ApiOperation({
    summary: 'Start employer LinkedIn sign-in (browser redirect)',
  })
  linkedin(): void {}

  @Get('linkedin/callback')
  @EmployerLinkedinOauthCallback()
  linkedinCallback(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiResponseDto<AuthTokensResponseDto> | void> {
    return this.handleOauthCallback(
      OauthProviderEnum.LINKEDIN,
      env.EMPLOYER_LINKEDIN_SUCCESS_REDIRECT_URL,
      request,
      response,
    );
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
      : getCookie(request, COOKIES.EMPLOYER_REFRESH_TOKEN_COOKIE);
  }

  // Same as ContactAuthController.handleOauthCallback(), signing in as an
  // employer.
  private async handleOauthCallback(
    provider: OauthProviderEnum,
    redirectUrl: string | undefined,
    request: Request,
    response: Response,
  ): Promise<ApiResponseDto<AuthTokensResponseDto> | void> {
    const data = await this.authService.oauthLogin(
      provider,
      request.user as OauthProfile,
      AuthSubjectEnum.EMPLOYER,
    );

    setAuthCookies(response, AuthSubjectEnum.EMPLOYER, data);

    // Tokens travel only in the httpOnly cookies, never in the URL.
    if (redirectUrl !== undefined) {
      return response.redirect(redirectUrl);
    }

    return {
      success: true,
      message: 'Logged in successfully',
      data,
    };
  }
}
