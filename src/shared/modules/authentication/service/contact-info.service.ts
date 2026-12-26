import {
  ConflictException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';

import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { EmailChangeNoticesService } from '@/auth/email-change-notices/service';
import { EmailsService } from '@/auth/emails/service';
import {
  SendContactInfoOtpDto,
  VerifyContactInfoOtpDto,
} from '@/shared/modules/authentication/dto';
import { ContactInfoOtpNotification } from '@/shared/modules/authentication/notifications';
import { NotificationService } from '@/shared/modules/notification/notification.service';
import { VerificationTokenPurposeEnum } from '@/shared/types';
import { OtpService } from './otp.service';

const INCORRECT_OTP = 'Incorrect email or otp';

// Changes the primary email of a signed-in contact, candidate or employer, or
// adds the first one. It is only saved once the code sent to it is verified.
@Injectable()
export class ContactInfoService {
  constructor(
    private readonly contactsService: ContactsService,
    private readonly emailsService: EmailsService,
    private readonly otpService: OtpService,
    private readonly notificationService: NotificationService,
    private readonly emailChangeNoticesService: EmailChangeNoticesService,
  ) {}

  async sendOtp(
    contact: ContactEntity,
    dto: SendContactInfoOtpDto,
    isEmployerSession: boolean,
  ) {
    const { contactId } = contact;
    const purpose = VerificationTokenPurposeEnum.CONTACT_EMAIL_OTP;
    this.checkSignedIn(contactId, dto);
    await this.contactsService.checkCanChangeEmail(contact, isEmployerSession);
    await this.checkAvailable(contactId, dto.email);

    const { otp, tokenHash } = await this.otpService.createWithinLimits(
      contactId,
      purpose,
      dto.email,
    );

    const isQueued = await this.notificationService.send(
      { contactId, email: dto.email },
      new ContactInfoOtpNotification(otp),
    );

    if (!isQueued) {
      await this.otpService.discard(tokenHash, purpose);
      throw new ServiceUnavailableException(
        'Could not send the otp, please try again',
      );
    }
  }

  // Everything else is checked before the code, so a request refused for
  // another reason doesn't use it up, and again when saving. The code is used
  // up, the email saved and the notice to the previous one recorded together:
  // when saving fails, the code still works. The token is locked before the
  // contact, the order OtpService.createWithinLimits() follows too.
  async verifyOtp(
    contact: ContactEntity,
    dto: VerifyContactInfoOtpDto,
    isEmployerSession: boolean,
  ) {
    const { contactId } = contact;
    const purpose = VerificationTokenPurposeEnum.CONTACT_EMAIL_OTP;
    this.checkSignedIn(contactId, dto);
    await this.contactsService.checkCanChangeEmail(contact, isEmployerSession);
    await this.checkAvailable(contactId, dto.email);

    const tokenHash = await this.otpService.check(
      contactId,
      purpose,
      dto.email,
      dto.otp,
      INCORRECT_OTP,
    );

    await this.emailsService.transaction(async (manager) => {
      await this.otpService.consume(tokenHash, purpose, INCORRECT_OTP, manager);

      const previousEmail = await this.emailsService.saveVerifiedPrimary(
        contactId,
        dto.email,
        manager,
      );
      await this.contactsService.checkCanChangeEmail(
        contact,
        isEmployerSession,
        manager,
      );

      if (previousEmail !== null) {
        await this.emailChangeNoticesService.record(
          manager,
          contactId,
          previousEmail,
        );
      }
    });

    await this.emailChangeNoticesService.sendPending();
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
