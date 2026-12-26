import { createHash } from 'crypto';
import { createMock, DeepMocked } from '@golevelup/ts-jest';
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  InternalServerErrorException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import argon2 from 'argon2';

import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { EmailEntity } from '@/auth/emails/entity';
import { EmailsService } from '@/auth/emails/service';
import { OauthAccountsService } from '@/auth/oauth-accounts/service';
import { SessionEntity } from '@/auth/sessions/entity';
import { SessionsService } from '@/auth/sessions/service';
import { StaffsService } from '@/auth/staffs/service';
import { VerificationTokenEntity } from '@/auth/verification-tokens/entity';
import { VerificationTokensService } from '@/auth/verification-tokens/service';
import { SystemConfigsService } from '@/common/system-configs/service';
import {
  ContactEmailVerificationNotification,
  ContactPasswordResetNotification,
  LoginOtpNotification,
} from '@/shared/modules/authentication/notifications';
import {
  EmailVerificationTokenPayload,
  PasswordResetTokenPayload,
} from '@/shared/modules/authentication/type';
import { NotificationService } from '@/shared/modules/notification';
import { VerificationTokenPurposeEnum } from '@/shared/types';
import { AuthService } from './authentication.service';
import { OtpService } from './otp.service';

const EMAIL_VERIFICATION_SECRET = 'test-email-verification-secret-0123456789';
const CANDIDATE_VERIFY_EMAIL_URL = 'https://jobs.example.com/verify-email';
const PASSWORD_RESET_SECRET = 'test-password-reset-secret-0123456789abcd';
const CANDIDATE_RESET_PASSWORD_URL = 'https://jobs.example.com/reset-password';

jest.mock('@/env', () => {
  const actual = jest.requireActual<typeof import('@/env')>('@/env');

  return {
    env: {
      ...actual.env,
      EMAIL_VERIFICATION_SECRET: 'test-email-verification-secret-0123456789',
      CANDIDATE_VERIFY_EMAIL_URL: 'https://jobs.example.com/verify-email',
      PASSWORD_RESET_SECRET: 'test-password-reset-secret-0123456789abcd',
      CANDIDATE_RESET_PASSWORD_URL: 'https://jobs.example.com/reset-password',
    },
  };
});

describe('AuthService', () => {
  let service: AuthService;
  let jwtService: JwtService;
  let contactsService: DeepMocked<ContactsService>;
  let verificationTokensService: DeepMocked<VerificationTokensService>;
  let notificationService: DeepMocked<NotificationService>;
  let systemConfigService: DeepMocked<SystemConfigsService>;
  let emailsService: DeepMocked<EmailsService>;
  let sessionsService: DeepMocked<SessionsService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        OtpService,
        { provide: JwtService, useValue: new JwtService() },
        { provide: StaffsService, useValue: createMock<StaffsService>() },
        { provide: ContactsService, useValue: createMock<ContactsService>() },
        { provide: SessionsService, useValue: createMock<SessionsService>() },
        {
          provide: OauthAccountsService,
          useValue: createMock<OauthAccountsService>(),
        },
        {
          provide: VerificationTokensService,
          useValue: createMock<VerificationTokensService>(),
        },
        {
          provide: NotificationService,
          useValue: createMock<NotificationService>(),
        },
        {
          provide: SystemConfigsService,
          useValue: createMock<SystemConfigsService>(),
        },
        { provide: EmailsService, useValue: createMock<EmailsService>() },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jwtService = module.get(JwtService);
    contactsService = module.get(ContactsService);
    verificationTokensService = module.get(VerificationTokensService);
    notificationService = module.get(NotificationService);
    systemConfigService = module.get(SystemConfigsService);
    emailsService = module.get(EmailsService);
    sessionsService = module.get(SessionsService);
  });

  // The token from the verifyUrl of the n-th queued verification email.
  function getSentVerificationToken(callIndex: number) {
    const [, notification] = notificationService.send.mock.calls[callIndex];
    const verifyUrl = (
      notification as ContactEmailVerificationNotification
    ).toMail({}).variables?.verifyUrl as string;

    expect(verifyUrl.startsWith(`${CANDIDATE_VERIFY_EMAIL_URL}?token=`)).toBe(
      true,
    );

    return new URL(verifyUrl).searchParams.get('token') as string;
  }

  describe('contactSignup', () => {
    it('emails a link bound to the signed-up email and logs in', async () => {
      const contact = {
        contactId: 'contact-1',
        firstName: 'Jane',
      } as ContactEntity;
      const session = { sessionId: 'session-1' } as SessionEntity;
      contactsService.signupCandidate.mockResolvedValue(contact);
      sessionsService.create.mockResolvedValue(session);
      systemConfigService.findActiveValueByKey.mockResolvedValue('1440');

      const result = await service.contactSignup({
        email: 'jane.doe@gmail.com',
        password: 'S3curePass!',
        firstName: 'Jane',
      });

      expect(result.accessToken).toEqual(expect.any(String));
      expect(notificationService.send).toHaveBeenCalledWith(
        { contactId: 'contact-1', email: 'jane.doe@gmail.com', name: 'Jane' },
        expect.any(ContactEmailVerificationNotification),
      );

      const token = getSentVerificationToken(0);
      const payload =
        await jwtService.verifyAsync<EmailVerificationTokenPayload>(token, {
          secret: EMAIL_VERIFICATION_SECRET,
        });
      expect(payload.sub).toBe('contact-1');
      expect(payload.email).toBe('jane.doe@gmail.com');
      expect(payload.purpose).toBe(
        VerificationTokenPurposeEnum.EMAIL_VERIFICATION,
      );
      expect(systemConfigService.findActiveValueByKey).toHaveBeenCalledWith(
        'EMAIL_VERIFICATION_LINK_EXPIRY',
      );
      const { iat, exp } = jwtService.decode<{ iat: number; exp: number }>(
        token,
      );
      expect(exp - iat).toBe(24 * 60 * 60);
      const [, notification] = notificationService.send.mock.calls[0];
      expect(
        (notification as ContactEmailVerificationNotification).toMail({})
          .variables?.expiresInMinutes,
      ).toBe(1440);
      expect(verificationTokensService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          contactId: 'contact-1',
          tokenHash: createHash('sha256').update(payload.jti).digest('hex'),
          purpose: VerificationTokenPurposeEnum.EMAIL_VERIFICATION,
        }),
      );
    });

    it('still logs in when the link can not be created', async () => {
      const contact = {
        contactId: 'contact-1',
        firstName: 'Jane',
      } as ContactEntity;
      const session = { sessionId: 'session-1' } as SessionEntity;
      contactsService.signupCandidate.mockResolvedValue(contact);
      verificationTokensService.create.mockRejectedValue(
        new Error('database down'),
      );
      sessionsService.create.mockResolvedValue(session);

      const result = await service.contactSignup({
        email: 'jane.doe@gmail.com',
        password: 'S3curePass!',
        firstName: 'Jane',
      });

      expect(result.accessToken).toEqual(expect.any(String));
      expect(notificationService.send).not.toHaveBeenCalled();
    });
  });

  describe('contactVerifyEmail', () => {
    it('verifies the email inside the token, not the primary one', async () => {
      const primaryEmail = {
        emailId: 'email-1',
        email: 'jane.doe@gmail.com',
        verifiedAt: null,
      } as EmailEntity;
      const secondEmail = {
        emailId: 'email-2',
        email: 'jane.work@school.edu',
        verifiedAt: null,
      } as EmailEntity;
      const contact = {
        contactId: 'contact-1',
        deactivatedAt: null,
        emails: [primaryEmail, secondEmail],
      } as ContactEntity;
      const token = await jwtService.signAsync(
        {
          sub: 'contact-1',
          email: 'jane.work@school.edu',
          purpose: VerificationTokenPurposeEnum.EMAIL_VERIFICATION,
          jti: 'token-id-1',
        },
        { secret: EMAIL_VERIFICATION_SECRET, expiresIn: 60 },
      );
      contactsService.findOneByIdForAuth.mockResolvedValue(contact);
      verificationTokensService.consume.mockResolvedValue(true);

      await service.contactVerifyEmail({ token });

      expect(verificationTokensService.consume).toHaveBeenCalledWith(
        createHash('sha256').update('token-id-1').digest('hex'),
        VerificationTokenPurposeEnum.EMAIL_VERIFICATION,
      );
      expect(emailsService.update).toHaveBeenCalledWith('email-2', {
        verified: true,
      });
    });

    it('rejects a token signed with another secret', async () => {
      const token = await jwtService.signAsync(
        {
          sub: 'contact-1',
          email: 'jane.doe@gmail.com',
          purpose: VerificationTokenPurposeEnum.EMAIL_VERIFICATION,
          jti: 'token-id-1',
        },
        { secret: 'some-other-secret-that-is-long-enough-0123', expiresIn: 60 },
      );

      await expect(service.contactVerifyEmail({ token })).rejects.toThrow(
        BadRequestException,
      );

      expect(contactsService.findOneByIdForAuth).not.toHaveBeenCalled();
      expect(emailsService.update).not.toHaveBeenCalled();
    });

    it('rejects an email that no longer belongs to the contact', async () => {
      const email = {
        emailId: 'email-1',
        email: 'jane.doe@gmail.com',
        verifiedAt: null,
      } as EmailEntity;
      const contact = {
        contactId: 'contact-1',
        deactivatedAt: null,
        emails: [email],
      } as ContactEntity;
      const token = await jwtService.signAsync(
        {
          sub: 'contact-1',
          email: 'removed@gmail.com',
          purpose: VerificationTokenPurposeEnum.EMAIL_VERIFICATION,
          jti: 'token-id-1',
        },
        { secret: EMAIL_VERIFICATION_SECRET, expiresIn: 60 },
      );
      contactsService.findOneByIdForAuth.mockResolvedValue(contact);

      await expect(service.contactVerifyEmail({ token })).rejects.toThrow(
        BadRequestException,
      );

      expect(verificationTokensService.consume).not.toHaveBeenCalled();
      expect(emailsService.update).not.toHaveBeenCalled();
    });

    it('rejects a link that was already used', async () => {
      const email = {
        emailId: 'email-1',
        email: 'jane.doe@gmail.com',
        verifiedAt: null,
      } as EmailEntity;
      const contact = {
        contactId: 'contact-1',
        deactivatedAt: null,
        emails: [email],
      } as ContactEntity;
      const token = await jwtService.signAsync(
        {
          sub: 'contact-1',
          email: 'jane.doe@gmail.com',
          purpose: VerificationTokenPurposeEnum.EMAIL_VERIFICATION,
          jti: 'token-id-1',
        },
        { secret: EMAIL_VERIFICATION_SECRET, expiresIn: 60 },
      );
      contactsService.findOneByIdForAuth.mockResolvedValue(contact);
      verificationTokensService.consume.mockResolvedValue(false);

      await expect(service.contactVerifyEmail({ token })).rejects.toThrow(
        BadRequestException,
      );

      expect(emailsService.update).not.toHaveBeenCalled();
    });

    it('rejects an email that is already verified', async () => {
      const email = {
        emailId: 'email-1',
        email: 'jane.doe@gmail.com',
        verifiedAt: new Date('2026-11-01T00:00:00.000Z'),
      } as EmailEntity;
      const contact = {
        contactId: 'contact-1',
        deactivatedAt: null,
        emails: [email],
      } as ContactEntity;
      const token = await jwtService.signAsync(
        {
          sub: 'contact-1',
          email: 'jane.doe@gmail.com',
          purpose: VerificationTokenPurposeEnum.EMAIL_VERIFICATION,
          jti: 'token-id-1',
        },
        { secret: EMAIL_VERIFICATION_SECRET, expiresIn: 60 },
      );
      contactsService.findOneByIdForAuth.mockResolvedValue(contact);

      await expect(service.contactVerifyEmail({ token })).rejects.toThrow(
        'Email is already verified',
      );

      expect(verificationTokensService.consume).not.toHaveBeenCalled();
    });
  });

  describe('contactResendEmailVerification', () => {
    it('emails a new link to the requested email', async () => {
      const primaryEmail = {
        emailId: 'email-1',
        email: 'jane.doe@gmail.com',
        verifiedAt: new Date('2026-11-01T00:00:00.000Z'),
      } as EmailEntity;
      const secondEmail = {
        emailId: 'email-2',
        email: 'jane.work@school.edu',
        verifiedAt: null,
      } as EmailEntity;
      const contact = {
        contactId: 'contact-1',
        firstName: 'Jane',
        emails: [primaryEmail, secondEmail],
      } as ContactEntity;
      contactsService.findOneByIdForAuth.mockResolvedValue(contact);
      systemConfigService.findActiveValueByKey.mockResolvedValue('1440');
      verificationTokensService.findLatest.mockResolvedValue(null);

      await service.contactResendEmailVerification('contact-1', {
        email: 'Jane.Work@School.edu',
      });

      expect(notificationService.send).toHaveBeenCalledWith(
        { contactId: 'contact-1', email: 'jane.work@school.edu', name: 'Jane' },
        expect.any(ContactEmailVerificationNotification),
      );
      const payload =
        await jwtService.verifyAsync<EmailVerificationTokenPayload>(
          getSentVerificationToken(0),
          { secret: EMAIL_VERIFICATION_SECRET },
        );
      expect(payload.email).toBe('jane.work@school.edu');
    });

    it("rejects an email that isn't the contact's", async () => {
      const email = {
        emailId: 'email-1',
        email: 'jane.doe@gmail.com',
        verifiedAt: null,
      } as EmailEntity;
      const contact = {
        contactId: 'contact-1',
        firstName: 'Jane',
        emails: [email],
      } as ContactEntity;
      contactsService.findOneByIdForAuth.mockResolvedValue(contact);

      await expect(
        service.contactResendEmailVerification('contact-1', {
          email: 'someone.else@gmail.com',
        }),
      ).rejects.toThrow('This email does not belong to your account');

      expect(notificationService.send).not.toHaveBeenCalled();
    });

    it('rejects a resend within the cooldown', async () => {
      const email = {
        emailId: 'email-1',
        email: 'jane.doe@gmail.com',
        verifiedAt: null,
      } as EmailEntity;
      const contact = {
        contactId: 'contact-1',
        firstName: 'Jane',
        emails: [email],
      } as ContactEntity;
      const lastToken = { createdAt: new Date() } as VerificationTokenEntity;
      contactsService.findOneByIdForAuth.mockResolvedValue(contact);
      verificationTokensService.findLatest.mockResolvedValue(lastToken);

      const error = await service
        .contactResendEmailVerification('contact-1', {
          email: 'jane.doe@gmail.com',
        })
        .catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(
        HttpStatus.TOO_MANY_REQUESTS,
      );
      expect(notificationService.send).not.toHaveBeenCalled();
    });
  });

  describe('employerEmailLogin', () => {
    it('queues the login otp through the notification module', async () => {
      const contact = {
        contactId: 'contact-1',
        deactivatedAt: null,
      } as ContactEntity;
      contactsService.findByEmail.mockResolvedValue(contact);
      contactsService.isEmployer.mockReturnValue(true);
      verificationTokensService.findLatest.mockResolvedValue(null);
      systemConfigService.findActiveValueByKey.mockResolvedValue('10');

      await service.employerEmailLogin({ email: 'jane.doe@campbell.edu' });

      expect(notificationService.send).toHaveBeenCalledWith(
        { contactId: 'contact-1', email: 'jane.doe@campbell.edu' },
        expect.any(LoginOtpNotification),
      );
      const [, notification] = notificationService.send.mock.calls[0];
      const otp = (notification as LoginOtpNotification).toMail().variables
        ?.otp as string;
      const [storedToken] = verificationTokensService.create.mock.calls[0];
      expect(storedToken.purpose).toBe(
        VerificationTokenPurposeEnum.EMPLOYER_LOGIN,
      );
      expect(
        await argon2.verify(
          storedToken.tokenHash,
          `jane.doe@campbell.edu:${otp}`,
        ),
      ).toBe(true);
    });

    it('sends nothing and does not throw inside the resend cooldown', async () => {
      const contact = {
        contactId: 'contact-1',
        deactivatedAt: null,
      } as ContactEntity;
      const lastToken = { createdAt: new Date() } as VerificationTokenEntity;
      contactsService.findByEmail.mockResolvedValue(contact);
      contactsService.isEmployer.mockReturnValue(true);
      verificationTokensService.findLatest.mockResolvedValue(lastToken);

      await service.employerEmailLogin({ email: 'jane.doe@campbell.edu' });

      expect(verificationTokensService.create).not.toHaveBeenCalled();
      expect(notificationService.send).not.toHaveBeenCalled();
    });
  });

  describe('contactEmailLogin', () => {
    it('emails a login otp bound to the given email', async () => {
      const contact = {
        contactId: 'contact-1',
        deactivatedAt: null,
      } as ContactEntity;
      contactsService.findOneByEmailForAuth.mockResolvedValue(contact);
      verificationTokensService.findLatest.mockResolvedValue(null);
      systemConfigService.findActiveValueByKey.mockResolvedValue('10');

      await service.contactEmailLogin({ email: 'Jane.Doe@gmail.com' });

      expect(notificationService.send).toHaveBeenCalledWith(
        { contactId: 'contact-1', email: 'Jane.Doe@gmail.com' },
        expect.any(LoginOtpNotification),
      );
      const [, notification] = notificationService.send.mock.calls[0];
      const otp = (notification as LoginOtpNotification).toMail().variables
        ?.otp as string;
      const [storedToken] = verificationTokensService.create.mock.calls[0];
      expect(storedToken.purpose).toBe(
        VerificationTokenPurposeEnum.CONTACT_LOGIN,
      );
      expect(
        await argon2.verify(storedToken.tokenHash, `jane.doe@gmail.com:${otp}`),
      ).toBe(true);
    });

    it('does nothing for an email without an account', async () => {
      contactsService.findOneByEmailForAuth.mockResolvedValue(null);

      await service.contactEmailLogin({ email: 'nobody@gmail.com' });

      expect(verificationTokensService.create).not.toHaveBeenCalled();
      expect(notificationService.send).not.toHaveBeenCalled();
    });

    it('does nothing for a deactivated contact', async () => {
      const contact = {
        contactId: 'contact-1',
        deactivatedAt: new Date('2026-11-01T00:00:00.000Z'),
      } as ContactEntity;
      contactsService.findOneByEmailForAuth.mockResolvedValue(contact);

      await service.contactEmailLogin({ email: 'jane.doe@gmail.com' });

      expect(notificationService.send).not.toHaveBeenCalled();
    });

    it('sends nothing and does not throw inside the resend cooldown', async () => {
      const contact = {
        contactId: 'contact-1',
        deactivatedAt: null,
      } as ContactEntity;
      const lastToken = { createdAt: new Date() } as VerificationTokenEntity;
      contactsService.findOneByEmailForAuth.mockResolvedValue(contact);
      verificationTokensService.findLatest.mockResolvedValue(lastToken);

      await service.contactResendEmailLoginOtp({ email: 'jane.doe@gmail.com' });

      expect(verificationTokensService.create).not.toHaveBeenCalled();
      expect(notificationService.send).not.toHaveBeenCalled();
    });
  });

  describe('contactVerifyEmailLogin', () => {
    it('logs in and verifies the email when the otp is correct', async () => {
      const email = {
        emailId: 'email-1',
        email: 'jane.doe@gmail.com',
        verifiedAt: null,
      } as EmailEntity;
      const contact = {
        contactId: 'contact-1',
        deactivatedAt: null,
        emails: [email],
      } as ContactEntity;
      const token = {
        tokenHash: await argon2.hash('jane.doe@gmail.com:123456'),
        failedAttempts: 0,
        expiresAt: new Date(Date.now() + 60_000),
      } as VerificationTokenEntity;
      const session = { sessionId: 'session-1' } as SessionEntity;
      contactsService.findOneByEmailForAuth.mockResolvedValue(contact);
      verificationTokensService.findLatest.mockResolvedValue(token);
      verificationTokensService.consume.mockResolvedValue(true);
      sessionsService.create.mockResolvedValue(session);

      const result = await service.contactVerifyEmailLogin({
        email: 'jane.doe@gmail.com',
        otp: 123456,
      });

      expect(result.accessToken).toEqual(expect.any(String));
      expect(verificationTokensService.findLatest).toHaveBeenCalledWith(
        'contact-1',
        VerificationTokenPurposeEnum.CONTACT_LOGIN,
      );
      expect(emailsService.update).toHaveBeenCalledWith('email-1', {
        verified: true,
      });
      expect(verificationTokensService.consume).toHaveBeenCalledWith(
        token.tokenHash,
        VerificationTokenPurposeEnum.CONTACT_LOGIN,
      );
    });

    it.each([
      ['the code was used by a concurrent request', 1, false],
      ['concurrent guesses used up the attempts', 6, true],
    ])('rejects the right otp when %s', async (_, attempts, isConsumed) => {
      contactsService.findOneByEmailForAuth.mockResolvedValue({
        contactId: 'contact-1',
        deactivatedAt: null,
        emails: [{ emailId: 'email-1', email: 'jane.doe@gmail.com' }],
      } as ContactEntity);
      verificationTokensService.findLatest.mockResolvedValue({
        tokenHash: await argon2.hash('jane.doe@gmail.com:123456'),
        failedAttempts: 0,
        expiresAt: new Date(Date.now() + 60_000),
      } as VerificationTokenEntity);
      verificationTokensService.incrementFailedAttempts.mockResolvedValue(
        attempts,
      );
      verificationTokensService.consume.mockResolvedValue(isConsumed);

      await expect(
        service.contactVerifyEmailLogin({
          email: 'jane.doe@gmail.com',
          otp: 123456,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(sessionsService.create).not.toHaveBeenCalled();
    });

    it("rejects a code that was sent to the contact's other email", async () => {
      const secondEmail = {
        emailId: 'email-2',
        email: 'jane.work@school.edu',
        verifiedAt: null,
      } as EmailEntity;
      const contact = {
        contactId: 'contact-1',
        deactivatedAt: null,
        emails: [secondEmail],
      } as ContactEntity;
      const tokenSentToPrimaryEmail = {
        tokenHash: await argon2.hash('jane.doe@gmail.com:123456'),
        failedAttempts: 0,
        expiresAt: new Date(Date.now() + 60_000),
      } as VerificationTokenEntity;
      contactsService.findOneByEmailForAuth.mockResolvedValue(contact);
      verificationTokensService.findLatest.mockResolvedValue(
        tokenSentToPrimaryEmail,
      );
      verificationTokensService.incrementFailedAttempts.mockResolvedValue(1);

      await expect(
        service.contactVerifyEmailLogin({
          email: 'jane.work@school.edu',
          otp: 123456,
        }),
      ).rejects.toThrow(BadRequestException);

      expect(emailsService.update).not.toHaveBeenCalled();
      expect(sessionsService.create).not.toHaveBeenCalled();
    });

    it('rejects a wrong otp and counts the failed attempt', async () => {
      const email = {
        emailId: 'email-1',
        email: 'jane.doe@gmail.com',
        verifiedAt: null,
      } as EmailEntity;
      const contact = {
        contactId: 'contact-1',
        deactivatedAt: null,
        emails: [email],
      } as ContactEntity;
      const token = {
        tokenHash: await argon2.hash('jane.doe@gmail.com:123456'),
        failedAttempts: 0,
        expiresAt: new Date(Date.now() + 60_000),
      } as VerificationTokenEntity;
      contactsService.findOneByEmailForAuth.mockResolvedValue(contact);
      verificationTokensService.findLatest.mockResolvedValue(token);
      verificationTokensService.incrementFailedAttempts.mockResolvedValue(1);

      await expect(
        service.contactVerifyEmailLogin({
          email: 'jane.doe@gmail.com',
          otp: 654321,
        }),
      ).rejects.toThrow('Incorrect email or otp');

      expect(
        verificationTokensService.incrementFailedAttempts,
      ).toHaveBeenCalledWith(token);
      expect(sessionsService.create).not.toHaveBeenCalled();
    });

    it('rejects an email without an account', async () => {
      contactsService.findOneByEmailForAuth.mockResolvedValue(null);

      await expect(
        service.contactVerifyEmailLogin({
          email: 'nobody@gmail.com',
          otp: 123456,
        }),
      ).rejects.toThrow('Incorrect email or otp');

      expect(verificationTokensService.findLatest).not.toHaveBeenCalled();
    });
  });

  describe('contactForgotPassword', () => {
    it('emails a single-use reset link bound to the requested email', async () => {
      const email = {
        emailId: 'email-1',
        email: 'jane.doe@gmail.com',
        verifiedAt: null,
      } as EmailEntity;
      const contact = {
        contactId: 'contact-1',
        firstName: 'Jane',
        deactivatedAt: null,
        emails: [email],
      } as ContactEntity;
      contactsService.findOneByEmailForAuth.mockResolvedValue(contact);
      verificationTokensService.findLatest.mockResolvedValue(null);
      systemConfigService.findActiveValueByKey.mockResolvedValue('60');

      await service.contactForgotPassword({ email: 'Jane.Doe@gmail.com' });

      expect(
        verificationTokensService.deleteAllForContact,
      ).toHaveBeenCalledWith(
        'contact-1',
        VerificationTokenPurposeEnum.PASSWORD_RESET,
      );
      expect(notificationService.send).toHaveBeenCalledWith(
        { contactId: 'contact-1', email: 'jane.doe@gmail.com', name: 'Jane' },
        expect.any(ContactPasswordResetNotification),
      );

      const [, notification] = notificationService.send.mock.calls[0];
      const resetUrl = (
        notification as ContactPasswordResetNotification
      ).toMail({}).variables?.resetUrl as string;
      expect(
        resetUrl.startsWith(`${CANDIDATE_RESET_PASSWORD_URL}?token=`),
      ).toBe(true);

      const token = new URL(resetUrl).searchParams.get('token') as string;
      const payload = await jwtService.verifyAsync<PasswordResetTokenPayload>(
        token,
        { secret: PASSWORD_RESET_SECRET },
      );
      expect(payload.sub).toBe('contact-1');
      expect(payload.email).toBe('jane.doe@gmail.com');
      expect(payload.purpose).toBe(VerificationTokenPurposeEnum.PASSWORD_RESET);
      expect(systemConfigService.findActiveValueByKey).toHaveBeenCalledWith(
        'PASSWORD_RESET_LINK_EXPIRY',
      );
      const { iat, exp } = jwtService.decode<{ iat: number; exp: number }>(
        token,
      );
      expect(exp - iat).toBe(60 * 60);
      expect(
        (notification as ContactPasswordResetNotification).toMail({}).variables
          ?.expiresInMinutes,
      ).toBe(60);
      expect(verificationTokensService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          contactId: 'contact-1',
          tokenHash: createHash('sha256').update(payload.jti).digest('hex'),
          purpose: VerificationTokenPurposeEnum.PASSWORD_RESET,
        }),
      );
    });

    it('does nothing for an email without an account', async () => {
      contactsService.findOneByEmailForAuth.mockResolvedValue(null);
      systemConfigService.findActiveValueByKey.mockResolvedValue('60');

      await service.contactForgotPassword({ email: 'nobody@gmail.com' });

      expect(verificationTokensService.create).not.toHaveBeenCalled();
      expect(notificationService.send).not.toHaveBeenCalled();
    });

    it('does nothing for a deactivated contact', async () => {
      const email = {
        emailId: 'email-1',
        email: 'jane.doe@gmail.com',
        verifiedAt: null,
      } as EmailEntity;
      const contact = {
        contactId: 'contact-1',
        deactivatedAt: new Date('2026-11-01T00:00:00.000Z'),
        emails: [email],
      } as ContactEntity;
      contactsService.findOneByEmailForAuth.mockResolvedValue(contact);
      systemConfigService.findActiveValueByKey.mockResolvedValue('60');

      await service.contactForgotPassword({ email: 'jane.doe@gmail.com' });

      expect(verificationTokensService.create).not.toHaveBeenCalled();
      expect(notificationService.send).not.toHaveBeenCalled();
    });

    it('sends nothing and does not throw inside the resend cooldown', async () => {
      const email = {
        emailId: 'email-1',
        email: 'jane.doe@gmail.com',
        verifiedAt: null,
      } as EmailEntity;
      const contact = {
        contactId: 'contact-1',
        deactivatedAt: null,
        emails: [email],
      } as ContactEntity;
      const lastToken = { createdAt: new Date() } as VerificationTokenEntity;
      contactsService.findOneByEmailForAuth.mockResolvedValue(contact);
      verificationTokensService.findLatest.mockResolvedValue(lastToken);
      systemConfigService.findActiveValueByKey.mockResolvedValue('60');

      await service.contactForgotPassword({ email: 'jane.doe@gmail.com' });

      expect(
        verificationTokensService.deleteAllForContact,
      ).not.toHaveBeenCalled();
      expect(verificationTokensService.create).not.toHaveBeenCalled();
      expect(notificationService.send).not.toHaveBeenCalled();
    });
    it('uses the configured expiry for the link and the email', async () => {
      const email = {
        emailId: 'email-1',
        email: 'jane.doe@gmail.com',
        verifiedAt: null,
      } as EmailEntity;
      const contact = {
        contactId: 'contact-1',
        firstName: 'Jane',
        deactivatedAt: null,
        emails: [email],
      } as ContactEntity;
      contactsService.findOneByEmailForAuth.mockResolvedValue(contact);
      verificationTokensService.findLatest.mockResolvedValue(null);
      systemConfigService.findActiveValueByKey.mockResolvedValue('90');

      await service.contactForgotPassword({ email: 'jane.doe@gmail.com' });

      const [, notification] = notificationService.send.mock.calls[0];
      const mail = (notification as ContactPasswordResetNotification).toMail(
        {},
      );
      const token = new URL(
        mail.variables?.resetUrl as string,
      ).searchParams.get('token') as string;
      const { iat, exp } = jwtService.decode<{ iat: number; exp: number }>(
        token,
      );
      expect(exp - iat).toBe(90 * 60);
      expect(mail.variables?.expiresInMinutes).toBe(90);
    });

    it('fails before looking up the email when the expiry is not set', async () => {
      systemConfigService.findActiveValueByKey.mockResolvedValue(null);

      await expect(
        service.contactForgotPassword({ email: 'jane.doe@gmail.com' }),
      ).rejects.toThrow(InternalServerErrorException);

      expect(contactsService.findOneByEmailForAuth).not.toHaveBeenCalled();
      expect(notificationService.send).not.toHaveBeenCalled();
    });
  });

  describe('contactResetPassword', () => {
    it('sets the password, verifies the email and revokes all sessions', async () => {
      const email = {
        emailId: 'email-1',
        email: 'jane.doe@gmail.com',
        verifiedAt: null,
      } as EmailEntity;
      const contact = {
        contactId: 'contact-1',
        deactivatedAt: null,
        emails: [email],
      } as ContactEntity;
      const token = await jwtService.signAsync(
        {
          sub: 'contact-1',
          email: 'jane.doe@gmail.com',
          purpose: VerificationTokenPurposeEnum.PASSWORD_RESET,
          jti: 'token-id-1',
        },
        { secret: PASSWORD_RESET_SECRET, expiresIn: 60 },
      );
      contactsService.findOneByIdForAuth.mockResolvedValue(contact);
      verificationTokensService.consume.mockResolvedValue(true);

      await service.contactResetPassword({ token, password: 'N3wS3curePass!' });

      expect(verificationTokensService.consume).toHaveBeenCalledWith(
        createHash('sha256').update('token-id-1').digest('hex'),
        VerificationTokenPurposeEnum.PASSWORD_RESET,
      );
      expect(contactsService.updatePassword).toHaveBeenCalledWith(
        'contact-1',
        'N3wS3curePass!',
      );
      expect(emailsService.update).toHaveBeenCalledWith('email-1', {
        verified: true,
      });
      expect(sessionsService.revokeAllForContact).toHaveBeenCalledWith(
        'contact-1',
      );
    });

    it('does not re-verify an email that is already verified', async () => {
      const email = {
        emailId: 'email-1',
        email: 'jane.doe@gmail.com',
        verifiedAt: new Date('2026-11-01T00:00:00.000Z'),
      } as EmailEntity;
      const contact = {
        contactId: 'contact-1',
        deactivatedAt: null,
        emails: [email],
      } as ContactEntity;
      const token = await jwtService.signAsync(
        {
          sub: 'contact-1',
          email: 'jane.doe@gmail.com',
          purpose: VerificationTokenPurposeEnum.PASSWORD_RESET,
          jti: 'token-id-1',
        },
        { secret: PASSWORD_RESET_SECRET, expiresIn: 60 },
      );
      contactsService.findOneByIdForAuth.mockResolvedValue(contact);
      verificationTokensService.consume.mockResolvedValue(true);

      await service.contactResetPassword({ token, password: 'N3wS3curePass!' });

      expect(contactsService.updatePassword).toHaveBeenCalled();
      expect(emailsService.update).not.toHaveBeenCalled();
    });

    it('rejects an email verification token', async () => {
      const token = await jwtService.signAsync(
        {
          sub: 'contact-1',
          email: 'jane.doe@gmail.com',
          purpose: VerificationTokenPurposeEnum.EMAIL_VERIFICATION,
          jti: 'token-id-1',
        },
        { secret: EMAIL_VERIFICATION_SECRET, expiresIn: 60 },
      );

      await expect(
        service.contactResetPassword({ token, password: 'N3wS3curePass!' }),
      ).rejects.toThrow(BadRequestException);

      expect(contactsService.findOneByIdForAuth).not.toHaveBeenCalled();
      expect(contactsService.updatePassword).not.toHaveBeenCalled();
    });

    it('rejects an email that no longer belongs to the contact', async () => {
      const email = {
        emailId: 'email-1',
        email: 'jane.doe@gmail.com',
        verifiedAt: null,
      } as EmailEntity;
      const contact = {
        contactId: 'contact-1',
        deactivatedAt: null,
        emails: [email],
      } as ContactEntity;
      const token = await jwtService.signAsync(
        {
          sub: 'contact-1',
          email: 'removed@gmail.com',
          purpose: VerificationTokenPurposeEnum.PASSWORD_RESET,
          jti: 'token-id-1',
        },
        { secret: PASSWORD_RESET_SECRET, expiresIn: 60 },
      );
      contactsService.findOneByIdForAuth.mockResolvedValue(contact);

      await expect(
        service.contactResetPassword({ token, password: 'N3wS3curePass!' }),
      ).rejects.toThrow(BadRequestException);

      expect(verificationTokensService.consume).not.toHaveBeenCalled();
      expect(contactsService.updatePassword).not.toHaveBeenCalled();
    });

    it('rejects a deactivated contact', async () => {
      const email = {
        emailId: 'email-1',
        email: 'jane.doe@gmail.com',
        verifiedAt: null,
      } as EmailEntity;
      const contact = {
        contactId: 'contact-1',
        deactivatedAt: new Date('2026-11-01T00:00:00.000Z'),
        emails: [email],
      } as ContactEntity;
      const token = await jwtService.signAsync(
        {
          sub: 'contact-1',
          email: 'jane.doe@gmail.com',
          purpose: VerificationTokenPurposeEnum.PASSWORD_RESET,
          jti: 'token-id-1',
        },
        { secret: PASSWORD_RESET_SECRET, expiresIn: 60 },
      );
      contactsService.findOneByIdForAuth.mockResolvedValue(contact);

      await expect(
        service.contactResetPassword({ token, password: 'N3wS3curePass!' }),
      ).rejects.toThrow(BadRequestException);

      expect(contactsService.updatePassword).not.toHaveBeenCalled();
    });

    it('rejects a link that was already used or replaced', async () => {
      const email = {
        emailId: 'email-1',
        email: 'jane.doe@gmail.com',
        verifiedAt: null,
      } as EmailEntity;
      const contact = {
        contactId: 'contact-1',
        deactivatedAt: null,
        emails: [email],
      } as ContactEntity;
      const token = await jwtService.signAsync(
        {
          sub: 'contact-1',
          email: 'jane.doe@gmail.com',
          purpose: VerificationTokenPurposeEnum.PASSWORD_RESET,
          jti: 'token-id-1',
        },
        { secret: PASSWORD_RESET_SECRET, expiresIn: 60 },
      );
      contactsService.findOneByIdForAuth.mockResolvedValue(contact);
      verificationTokensService.consume.mockResolvedValue(false);

      await expect(
        service.contactResetPassword({ token, password: 'N3wS3curePass!' }),
      ).rejects.toThrow(BadRequestException);

      expect(contactsService.updatePassword).not.toHaveBeenCalled();
      expect(sessionsService.revokeAllForContact).not.toHaveBeenCalled();
    });
  });
});
