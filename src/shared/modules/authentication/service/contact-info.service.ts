import { ConflictException, Injectable } from '@nestjs/common';

import { EmailsService } from '@/auth/emails/service';
import {
  SendContactInfoOtpDto,
  VerifyContactInfoOtpDto,
} from '@/shared/modules/authentication/dto';
import {
  ContactEmailChangedNotification,
  ContactInfoOtpNotification,
} from '@/shared/modules/authentication/notifications';
import { NotificationService } from '@/shared/modules/notification/notification.service';
import { VerificationTokenPurposeEnum } from '@/shared/types';
import { OtpService } from './otp.service';

// Changes the primary email of a signed-in contact, candidate or employer, or
// adds the first one. It is only saved once the code sent to it is verified.
@Injectable()
export class ContactInfoService {
  constructor(
    private readonly emailsService: EmailsService,
    private readonly otpService: OtpService,
    private readonly notificationService: NotificationService,
  ) {}

  async sendOtp(contactId: string, dto: SendContactInfoOtpDto) {
    this.checkSignedIn(contactId, dto);
    await this.checkAvailable(contactId, dto.email);

    const otp = await this.otpService.createWithinLimits(
      contactId,
      VerificationTokenPurposeEnum.CONTACT_EMAIL_OTP,
      dto.email,
    );

    await this.notificationService.send(
      { contactId, email: dto.email },
      new ContactInfoOtpNotification(otp),
    );
  }

  // Everything else is checked before the code, so a request refused for
  // another reason doesn't use it up. Another contact can still take the
  // email in between: that is checked again when saving.
  async verifyOtp(contactId: string, dto: VerifyContactInfoOtpDto) {
    this.checkSignedIn(contactId, dto);
    await this.checkAvailable(contactId, dto.email);

    await this.otpService.verify(
      contactId,
      VerificationTokenPurposeEnum.CONTACT_EMAIL_OTP,
      dto.email,
      dto.otp,
      'Incorrect email or otp',
    );

    const previousEmail = await this.emailsService.saveVerifiedPrimary(
      contactId,
      dto.email,
    );

    // The previous primary email is told about the change.
    if (previousEmail !== null) {
      await this.notificationService.send(
        { contactId, email: previousEmail },
        new ContactEmailChangedNotification(),
      );
    }
  }

  private checkSignedIn(contactId: string, dto: SendContactInfoOtpDto) {
    if (dto.contactId != null && dto.contactId.toLowerCase() !== contactId) {
      throw new ConflictException(
        'You are signed in to a different account than the profile being edited. Reload and try again.',
      );
    }
  }

  // One already on the profile is fine while it isn't verified yet (e.g.
  // taken from a resume).
  private async checkAvailable(contactId: string, email: string) {
    const saved = await this.emailsService.findAllByAddress(email);

    if (saved.some((row) => row.contactId !== contactId)) {
      throw new ConflictException(
        'This email is already used by another account',
      );
    }

    if (saved.some((row) => row.verifiedAt !== null)) {
      throw new ConflictException(
        'This email is already verified on your profile',
      );
    }
  }
}
