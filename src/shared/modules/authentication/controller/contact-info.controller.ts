import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';

import { ContactEntity } from '@/auth/contacts/entity';
import { ApiSuccessResponseNoData } from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';
import {
  ContactAuth,
  CurrentContact,
  IsEmployerSession,
} from '@/shared/modules/authentication/decorator';
import {
  SendContactInfoOtpDto,
  VerifyContactInfoOtpDto,
} from '@/shared/modules/authentication/dto';
import { ContactInfoService } from '@/shared/modules/authentication/service';

// Email of the logged-in contact, candidate or employer, added or changed only
// after an otp sent to the new one is verified.
@Controller('contact-info')
@ApiTags('Contact Info Public')
@ContactAuth()
export class ContactInfoController {
  constructor(private readonly contactInfoService: ContactInfoService) {}

  @Post('send-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Send an otp to a new email',
    description:
      'For candidates and employers. Call it again to resend the otp, at most once per minute and 10 times a day.',
  })
  @ApiSuccessResponseNoData('Otp sent successfully')
  @ApiBadRequestResponse({ description: 'Email missing or invalid' })
  @ApiForbiddenResponse({
    description: 'An employer signed in with a candidate session',
  })
  @ApiConflictResponse({
    description:
      'Used by another account, already verified on my profile, or contactId is not the signed-in contact',
  })
  @ApiTooManyRequestsResponse({
    description: 'Otp requested too soon, or too many times today',
  })
  @ApiServiceUnavailableResponse({
    description: 'Otp could not be sent; it can be requested again right away',
  })
  async sendOtp(
    @CurrentContact() contact: ContactEntity,
    @IsEmployerSession() isEmployerSession: boolean,
    @Body() dto: SendContactInfoOtpDto,
  ): Promise<ApiResponseDto> {
    await this.contactInfoService.sendOtp(contact, dto, isEmployerSession);

    return { success: true, message: 'Otp sent successfully' };
  }

  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify the otp, then add or update my email',
    description:
      'For candidates and employers. Send the same email the otp was sent to. It replaces my primary email, or is added when I have none. The otp stops working after 5 wrong attempts.',
  })
  @ApiSuccessResponseNoData('Contact information saved successfully')
  @ApiBadRequestResponse({ description: 'Otp incorrect or expired' })
  @ApiForbiddenResponse({
    description: 'An employer signed in with a candidate session',
  })
  @ApiConflictResponse({
    description:
      'Used by another account, already verified on my profile, or contactId is not the signed-in contact',
  })
  async verifyOtp(
    @CurrentContact() contact: ContactEntity,
    @IsEmployerSession() isEmployerSession: boolean,
    @Body() dto: VerifyContactInfoOtpDto,
  ): Promise<ApiResponseDto> {
    await this.contactInfoService.verifyOtp(contact, dto, isEmployerSession);

    return {
      success: true,
      message: 'Contact information saved successfully',
    };
  }
}
