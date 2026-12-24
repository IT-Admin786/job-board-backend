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

import { ContactResponseDto, SignupContactDto } from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import { env } from '@/env';
import { AUTH_ROUTE_PREFIX, COOKIES } from '@/shared/constants';
import {
  ApiCreatedSuccessResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
} from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';
import {
  ClearAuthCookiesOnUnauthorized,
  ContactAuth,
  CurrentContact,
  GoogleOauthCallback,
  LinkedinOauthCallback,
} from '@/shared/modules/authentication/decorator';
import {
  AccessTokenResponseDto,
  AuthTokensResponseDto,
  EmailLoginDto,
  ForgotPasswordDto,
  LoginDto,
  RefreshTokenDto,
  ResendEmailVerificationDto,
  ResetPasswordDto,
  VerifyEmailDto,
  VerifyEmailLoginDto,
} from '@/shared/modules/authentication/dto';
import {
  GoogleAuthGuard,
  LinkedinAuthGuard,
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

@Controller(AUTH_ROUTE_PREFIX.CONTACT)
@ApiTags('Contact Auth')
export class ContactAuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signup')
  @ApiOperation({
    summary:
      'Sign up as a candidate with email and password; emails a verification link and logs in',
  })
  @ApiCreatedSuccessResponse(AuthTokensResponseDto, 'Signed up successfully')
  async signup(
    @Body() signupDto: SignupContactDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiResponseDto<AuthTokensResponseDto>> {
    const data = await this.authService.contactSignup(signupDto);

    setAuthCookies(response, AuthSubjectEnum.CONTACT, data);

    return {
      success: true,
      message:
        'Signed up successfully, a verification link has been sent to your email',
      data,
    };
  }

  // Public: the token in the link already says which contact and email it is
  // for, so the link works on any device without logging in.
  @Post('verify-email')
  @ApiOperation({
    summary: 'Verify an email with the token from the verification link',
  })
  @ApiSuccessResponseNoData('Email verified successfully')
  async verifyEmail(
    @Body() verifyEmailDto: VerifyEmailDto,
  ): Promise<ApiResponseDto> {
    await this.authService.contactVerifyEmail(verifyEmailDto);

    return {
      success: true,
      message: 'Email verified successfully',
    };
  }

  @Post('resend-verification-email')
  @ContactAuth()
  @ApiOperation({
    summary:
      "Email a new verification link to one of the logged in contact's unverified emails (at most once per minute)",
  })
  @ApiSuccessResponseNoData('Verification link sent to email')
  async resendVerificationEmail(
    @CurrentContact() contact: ContactEntity,
    @Body() resendEmailVerificationDto: ResendEmailVerificationDto,
  ): Promise<ApiResponseDto> {
    await this.authService.contactResendEmailVerification(
      contact.contactId,
      resendEmailVerificationDto,
    );

    return {
      success: true,
      message: 'Verification link sent to email',
    };
  }

  @Post('login')
  @ApiOperation({ summary: 'Log in as a contact with email and password' })
  @ApiSuccessResponse(AuthTokensResponseDto, 'Logged in successfully')
  async login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiResponseDto<AuthTokensResponseDto>> {
    const data = await this.authService.contactLogin(loginDto);

    setAuthCookies(response, AuthSubjectEnum.CONTACT, data);

    return {
      success: true,
      message: 'Logged in successfully',
      data,
    };
  }

  // Passwordless login: email-login sends a code, verify-email-login trades
  // it for tokens. The first two always answer the same way, so they never
  // tell whether the email has an account.
  @Post('email-login')
  @ApiOperation({ summary: 'Log in as a contact with an emailed otp' })
  @ApiSuccessResponseNoData(
    'If email exists, an otp has been sent to it, please verify',
  )
  async emailLogin(@Body() loginDto: EmailLoginDto): Promise<ApiResponseDto> {
    await this.authService.contactEmailLogin(loginDto);

    return {
      success: true,
      message: 'If email exists, an otp has been sent to it, please verify',
    };
  }

  @Post('resend-email-login-otp')
  @ApiOperation({
    summary: 'Resend the contact email login otp (at most once per minute)',
  })
  @ApiSuccessResponseNoData(
    'If email exists, an otp has been sent to it, please verify',
  )
  async resendEmailLoginOtp(
    @Body() loginDto: EmailLoginDto,
  ): Promise<ApiResponseDto> {
    await this.authService.contactResendEmailLoginOtp(loginDto);

    return {
      success: true,
      message: 'If email exists, an otp has been sent to it, please verify',
    };
  }

  @Post('verify-email-login')
  @ApiOperation({ summary: 'Verify the contact email login otp and log in' })
  @ApiSuccessResponse(AuthTokensResponseDto, 'Logged in successfully')
  async verifyEmailLogin(
    @Body() verifyEmailLoginDto: VerifyEmailLoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiResponseDto<AuthTokensResponseDto>> {
    const data =
      await this.authService.contactVerifyEmailLogin(verifyEmailLoginDto);

    setAuthCookies(response, AuthSubjectEnum.CONTACT, data);

    return {
      success: true,
      message: 'Logged in successfully',
      data,
    };
  }

  // Forgot password: forgot-password emails a reset link, reset-password
  // trades its token and a new password. forgot-password always answers the
  // same way, so it never tells whether the email has an account.
  @Post('forgot-password')
  @ApiOperation({
    summary:
      'Email a password reset link to a contact (at most once per minute)',
  })
  @ApiSuccessResponseNoData(
    'If email exists, a password reset link has been sent to it',
  )
  async forgotPassword(
    @Body() forgotPasswordDto: ForgotPasswordDto,
  ): Promise<ApiResponseDto> {
    await this.authService.contactForgotPassword(forgotPasswordDto);

    return {
      success: true,
      message: 'If email exists, a password reset link has been sent to it',
    };
  }

  // Public: the token in the link already says which contact it is for.
  // Logs the contact out everywhere, so the auth cookies are cleared too.
  @Post('reset-password')
  @ApiOperation({
    summary:
      'Set a new password with the token from the password reset link; revokes all sessions',
  })
  @ApiSuccessResponseNoData('Password reset successfully, please log in')
  async resetPassword(
    @Body() resetPasswordDto: ResetPasswordDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiResponseDto> {
    await this.authService.contactResetPassword(resetPasswordDto);

    clearAuthCookies(response, AuthSubjectEnum.CONTACT);

    return {
      success: true,
      message: 'Password reset successfully, please log in',
    };
  }

  @Post('refresh')
  @ClearAuthCookiesOnUnauthorized(
    AuthSubjectEnum.CONTACT,
    AuthCookieScopeEnum.ALL,
  )
  @ApiOperation({
    summary:
      'Get a new contact access token using the refresh token (cookie or body); the refresh token is not rotated',
  })
  @ApiSuccessResponse(AccessTokenResponseDto, 'Token refreshed successfully')
  async refresh(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiResponseDto<AccessTokenResponseDto>> {
    const data = await this.authService.contactRefresh(
      this.getRefreshToken(refreshTokenDto, request),
    );

    setAccessCookie(response, AuthSubjectEnum.CONTACT, data.accessToken);

    return {
      success: true,
      message: 'Token refreshed successfully',
      data,
    };
  }

  @Post('logout')
  @ApiOperation({
    summary: 'Log out: revoke the session and clear the contact auth cookies',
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
      await this.authService.contactLogout(
        this.getRefreshToken(refreshTokenDto, request),
      );
    } finally {
      clearAuthCookies(response, AuthSubjectEnum.CONTACT);
    }

    return {
      success: true,
      message: 'Logged out successfully',
    };
  }

  // Shared by contacts and employers; accepts either token.
  @Get('me')
  @ContactAuth()
  @ApiOperation({ summary: 'Get the authenticated contact or employer' })
  @ApiSuccessResponse(ContactResponseDto, 'Contact verified successfully')
  me(@CurrentContact() contact: ContactEntity): ApiResponseDto<ContactEntity> {
    return {
      success: true,
      message: 'Contact verified successfully',
      data: contact,
    };
  }

  // Browser navigates here; GoogleAuthGuard redirects to Google's consent
  // screen.
  @Get('google')
  @UseGuards(GoogleAuthGuard)
  @ApiOperation({ summary: 'Start Google sign-in (browser redirect)' })
  google(): void {}

  @Get('google/callback')
  @GoogleOauthCallback()
  googleCallback(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiResponseDto<AuthTokensResponseDto> | void> {
    return this.handleOauthCallback(
      OauthProviderEnum.GOOGLE,
      env.GOOGLE_SUCCESS_REDIRECT_URL,
      request,
      response,
    );
  }

  // Same as google/google/callback, for LinkedIn.
  @Get('linkedin')
  @UseGuards(LinkedinAuthGuard)
  @ApiOperation({ summary: 'Start LinkedIn sign-in (browser redirect)' })
  linkedin(): void {}

  @Get('linkedin/callback')
  @LinkedinOauthCallback()
  linkedinCallback(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiResponseDto<AuthTokensResponseDto> | void> {
    return this.handleOauthCallback(
      OauthProviderEnum.LINKEDIN,
      env.LINKEDIN_SUCCESS_REDIRECT_URL,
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
      : getCookie(request, COOKIES.CONTACT_REFRESH_TOKEN_COOKIE);
  }

  // The provider's guard has already exchanged the code and put the mapped
  // OauthProfile on request.user. With a redirect URL configured, success
  // goes back to the frontend; without one, the callback responds with JSON.
  // Errors are handled by OauthCallbackExceptionFilter.
  private async handleOauthCallback(
    provider: OauthProviderEnum,
    redirectUrl: string | undefined,
    request: Request,
    response: Response,
  ): Promise<ApiResponseDto<AuthTokensResponseDto> | void> {
    const data = await this.authService.oauthLogin(
      provider,
      request.user as OauthProfile,
    );

    setAuthCookies(response, AuthSubjectEnum.CONTACT, data);

    // Tokens travel only in the httpOnly cookies, never in the URL.
    if (redirectUrl !== undefined && redirectUrl !== '') {
      return response.redirect(redirectUrl);
    }

    return {
      success: true,
      message: 'Logged in successfully',
      data,
    };
  }
}
