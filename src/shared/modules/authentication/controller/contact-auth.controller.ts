import {
  Body,
  Controller,
  Get,
  HttpException,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiExcludeEndpoint, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';

import { ContactResponseDto } from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import { env } from '@/env';
import { COOKIES } from '@/shared/constants';
import {
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
} from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';
import {
  ContactOrEmployerAuth,
  CurrentContact,
} from '@/shared/modules/authentication/decorator';
import {
  AuthTokensResponseDto,
  LoginDto,
  RefreshTokenDto,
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
import { OauthProviderEnum } from '@/shared/types';
import { clearAuthCookies, getCookie, setAuthCookies } from '@/shared/utils';

@Controller('auth/contact')
@ApiTags('Contact Auth')
export class ContactAuthController {
  constructor(private readonly authService: AuthService) {}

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

  @Post('refresh')
  @ApiOperation({
    summary: 'Rotate contact tokens using a refresh token (cookie or body)',
  })
  @ApiSuccessResponse(AuthTokensResponseDto, 'Token refreshed successfully')
  async refresh(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiResponseDto<AuthTokensResponseDto>> {
    const data = await this.authService.contactRefresh(
      refreshTokenDto.refreshToken ||
        getCookie(request, COOKIES.CONTACT_REFRESH_TOKEN_COOKIE),
    );

    setAuthCookies(response, AuthSubjectEnum.CONTACT, data);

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
    await this.authService.contactLogout(
      refreshTokenDto.refreshToken ||
        getCookie(request, COOKIES.CONTACT_REFRESH_TOKEN_COOKIE),
    );

    clearAuthCookies(response, AuthSubjectEnum.CONTACT);

    return {
      success: true,
      message: 'Logged out successfully',
    };
  }

  // Shared by contacts and employers; accepts either token.
  @Get('me')
  @ContactOrEmployerAuth()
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
  @UseGuards(GoogleAuthGuard)
  @ApiExcludeEndpoint()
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
  @UseGuards(LinkedinAuthGuard)
  @ApiExcludeEndpoint()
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

  // The provider's guard has already exchanged the code and put the mapped
  // OauthProfile on request.user. With a redirect URL configured, success
  // and errors both go back to the frontend (errors as ?error=); without
  // one, the callback responds with JSON.
  private async handleOauthCallback(
    provider: OauthProviderEnum,
    redirectUrl: string | undefined,
    request: Request,
    response: Response,
  ): Promise<ApiResponseDto<AuthTokensResponseDto> | void> {
    try {
      const data = await this.authService.oauthLogin(
        provider,
        request.user as OauthProfile,
      );

      setAuthCookies(response, AuthSubjectEnum.CONTACT, data);

      // Tokens travel only in the httpOnly cookies, never in the URL.
      if (redirectUrl) return response.redirect(redirectUrl);

      return {
        success: true,
        message: 'Logged in successfully',
        data,
      };
    } catch (error) {
      if (!redirectUrl || !(error instanceof HttpException)) throw error;

      const url = new URL(redirectUrl);
      url.searchParams.set('error', error.message);

      return response.redirect(url.toString());
    }
  }
}
