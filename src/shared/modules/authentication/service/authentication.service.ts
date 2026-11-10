import { createHash, randomBytes, randomInt } from 'crypto';
import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import argon2 from 'argon2';
import { addMinutes } from 'date-fns';

import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { EmailsService } from '@/auth/emails/service';
import { OauthAccountsService } from '@/auth/oauth-accounts/service';
import { SessionEntity } from '@/auth/sessions/entity';
import { SessionsService } from '@/auth/sessions/service';
import { StaffsService } from '@/auth/staffs/service';
import { VerificationTokensService } from '@/auth/verification-tokens/service';
import { SystemConfigsService } from '@/common/system-configs/service';
import { env } from '@/env';
import {
  EmailLoginDto,
  LoginDto,
  VerifyEmailLoginDto,
} from '@/shared/modules/authentication/dto';
import {
  AccessTokenOnly,
  AccessTokenPayload,
  AuthSubjectEnum,
  AuthTokens,
  OauthProfile,
  RefreshTokenPayload,
} from '@/shared/modules/authentication/type';
import { EmailService } from '@/shared/modules/email';
import {
  MailCategoryEnum,
  OauthProviderEnum,
  VerificationTokenPurposeEnum,
} from '@/shared/types';

const INVALID_CREDENTIALS = 'Invalid email or password';
const ACCOUNT_DEACTIVATED = 'Account is Deactivated';
const INVALID_REFRESH_TOKEN = 'Invalid or expired refresh token';
const NOT_AN_EMPLOYER = 'This account is not an employer account';
const OTP_RESEND_COOLDOWN_MINUTES = 1;
const MAX_OTP_ATTEMPTS = 5;
const INCORRECT_OTP = 'Incorrect email or otp';
const FAILED_OTP_ATTEMPTS =
  'Too many incorrect attempts, please request a new otp';

// Subjects whose tokens are backed by a row in auth.sessions.
type SessionSubject = AuthSubjectEnum.CONTACT | AuthSubjectEnum.EMPLOYER;

const OAUTH_PROVIDER_NAMES: Partial<Record<OauthProviderEnum, string>> = {
  [OauthProviderEnum.GOOGLE]: 'Google',
  [OauthProviderEnum.LINKEDIN]: 'LinkedIn',
};

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly staffsService: StaffsService,
    private readonly contactsService: ContactsService,
    private readonly sessionsService: SessionsService,
    private readonly oauthAccountsService: OauthAccountsService,
    private readonly verificationTokensService: VerificationTokensService,
    private readonly emailSendingService: EmailService,
    private readonly systemConfigService: SystemConfigsService,
    private readonly emailService: EmailsService,
  ) {}

  async staffLogin(dto: LoginDto): Promise<AuthTokens> {
    const staff = await this.staffsService.findOneByEmailForAuth(dto.email);

    if (!staff) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    const isPasswordValid = await argon2.verify(
      staff.passwordHash,
      dto.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    if (staff.deactivatedAt !== null) {
      throw new UnauthorizedException(ACCOUNT_DEACTIVATED);
    }

    return this.signTokens(
      { sub: staff.staffId, type: AuthSubjectEnum.STAFF },
      {},
    );
  }

  // Staff refresh issues only a new access token. The refresh token is not
  // rotated, so a staff session ends JWT_REFRESH_EXPIRES_IN after login no
  // matter how active it is.
  async staffRefresh(
    refreshToken: string | undefined,
  ): Promise<AccessTokenOnly> {
    const payload = await this.verifyRefreshToken(
      refreshToken,
      AuthSubjectEnum.STAFF,
    );

    const staff = await this.staffsService.findOneByIdForAuth(payload.sub);

    if (!staff) {
      throw new UnauthorizedException(INVALID_REFRESH_TOKEN);
    }

    if (staff.deactivatedAt !== null) {
      throw new UnauthorizedException(ACCOUNT_DEACTIVATED);
    }

    return {
      accessToken: await this.signAccessToken({
        sub: staff.staffId,
        type: AuthSubjectEnum.STAFF,
      }),
    };
  }

  // Contacts — JWT + OAuth (Google, LinkedIn). Each login creates a row in
  // auth.sessions; the refresh token is rotated on every refresh and the
  // session is revoked on logout or when an already-rotated refresh token
  // is replayed.

  async contactLogin(dto: LoginDto): Promise<AuthTokens> {
    const contact = await this.verifyContactPassword(dto);
    return this.createContactSession(
      contact.contactId,
      AuthSubjectEnum.CONTACT,
    );
  }

  async contactRefresh(
    refreshToken: string | undefined,
  ): Promise<AccessTokenOnly> {
    return this.refreshSession(refreshToken, AuthSubjectEnum.CONTACT);
  }

  async contactLogout(refreshToken: string | undefined): Promise<void> {
    return this.logoutSession(refreshToken, AuthSubjectEnum.CONTACT);
  }

  // Employers — contacts with the employer role, signed in through
  // auth/employer. Same session flow as contacts, but with their own token
  // type and cookies, so a contact token is never accepted on an employer
  // route (and vice versa).
  // Emails a one-time login code. A new code can be requested once every
  // OTP_RESEND_COOLDOWN_MINUTES, and it replaces any earlier unused code.
  async employerEmailLogin(dto: EmailLoginDto) {
    const contact = await this.contactsService.findByEmail(dto.email);

    if (!contact) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    this.assertActiveEmployer(contact);

    const lastToken = await this.verificationTokensService.findLatest(
      contact.contactId,
      VerificationTokenPurposeEnum.EMPLOYER_LOGIN,
    );

    if (
      lastToken &&
      new Date() < addMinutes(lastToken.createdAt, OTP_RESEND_COOLDOWN_MINUTES)
    ) {
      throw new HttpException(
        `Please wait ${OTP_RESEND_COOLDOWN_MINUTES} minute before requesting a new otp`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    await this.sendEmailLoginOtp(contact.contactId, dto.email);
  }

  // Same as employerEmailLogin(), which already enforces the cooldown.
  async employerResendEmailLoginOtp(dto: EmailLoginDto) {
    return this.employerEmailLogin(dto);
  }

  // The code is invalidated after MAX_OTP_ATTEMPTS wrong guesses.
  async verifyEmailLoginOtp(dto: VerifyEmailLoginDto) {
    const contact = await this.contactsService.findByEmail(dto.email);

    if (!contact) {
      throw new BadRequestException(INCORRECT_OTP);
    }

    this.assertActiveEmployer(contact);

    const verificationToken = await this.verificationTokensService.findLatest(
      contact.contactId,
      VerificationTokenPurposeEnum.EMPLOYER_LOGIN,
    );

    if (!verificationToken) {
      throw new BadRequestException(INCORRECT_OTP);
    }

    if (verificationToken.failedAttempts >= MAX_OTP_ATTEMPTS) {
      throw new BadRequestException(FAILED_OTP_ATTEMPTS);
    }

    if (new Date() > verificationToken.expiresAt) {
      throw new BadRequestException(
        'Otp has expired, please request a new one.',
      );
    }

    const isHashValid = await argon2.verify(
      verificationToken.tokenHash,
      dto.otp.toString(),
    );

    if (!isHashValid) {
      const failedAttempts =
        await this.verificationTokensService.incrementFailedAttempts(
          verificationToken,
        );

      if (failedAttempts >= MAX_OTP_ATTEMPTS) {
        await this.verificationTokensService.deleteAllForContact(
          contact.contactId,
          VerificationTokenPurposeEnum.EMPLOYER_LOGIN,
        );
        throw new BadRequestException(FAILED_OTP_ATTEMPTS);
      }

      throw new BadRequestException(INCORRECT_OTP);
    }

    const email = await this.emailService.findOneByEmail(dto.email);
    await this.emailService.update(email.emailId, { verified: true });

    await this.verificationTokensService.deleteAllForContact(
      contact.contactId,
      VerificationTokenPurposeEnum.EMPLOYER_LOGIN,
    );

    return this.createContactSession(
      contact.contactId,
      AuthSubjectEnum.EMPLOYER,
    );
  }

  async employerLogin(dto: LoginDto): Promise<AuthTokens> {
    const { contactId } = await this.verifyContactPassword(dto);
    const contact = await this.contactsService.findOneByIdForAuth(contactId);

    if (!contact || !this.contactsService.isEmployer(contact)) {
      throw new UnauthorizedException(NOT_AN_EMPLOYER);
    }

    return this.createContactSession(contactId, AuthSubjectEnum.EMPLOYER);
  }

  async employerRefresh(
    refreshToken: string | undefined,
  ): Promise<AccessTokenOnly> {
    return this.refreshSession(refreshToken, AuthSubjectEnum.EMPLOYER);
  }

  async employerLogout(refreshToken: string | undefined): Promise<void> {
    return this.logoutSession(refreshToken, AuthSubjectEnum.EMPLOYER);
  }

  // Same flow for every provider:
  // 1. Provider account already linked → log in as that contact.
  // 2. Else, a contact already owns this (provider-verified) email → link
  //    it. Only when that contact can't have been set up by someone else to
  //    hijack the OAuth sign-in: either the email is verified on our side
  //    or the contact has no password.
  // 3. Else → sign up a new contact (applicant role, no password).
  // For the employer subject, step 3 signs up an employer instead, and a
  // contact found in step 1 or 2 is moved to the employer role.
  async oauthLogin(
    provider: OauthProviderEnum,
    profile: OauthProfile,
    subject: SessionSubject = AuthSubjectEnum.CONTACT,
  ): Promise<AuthTokens> {
    const linkedAccount =
      await this.oauthAccountsService.findByProviderUserIdForAuth(
        provider,
        profile.providerUserId,
      );

    let contactId = linkedAccount?.contactId;

    if (!contactId) {
      const contact = await this.findOrCreateOauthContact(
        provider,
        profile,
        subject,
      );
      contactId = contact.contactId;

      await this.oauthAccountsService.create({
        contactId,
        provider,
        providerUserId: profile.providerUserId,
      });
    }

    const contact = await this.contactsService.findOneByIdForAuth(contactId);

    if (!contact) {
      throw new UnauthorizedException('This account is not active');
    }

    if (contact.deactivatedAt !== null) {
      throw new UnauthorizedException(ACCOUNT_DEACTIVATED);
    }

    if (!contact.roleId && subject === AuthSubjectEnum.EMPLOYER) {
      await this.contactsService.assignEmployerRole(contact);
    }

    return this.createContactSession(contact.contactId, subject);
  }

  // Helpers

  // Expects the contact to be loaded with its role (e.g. findByEmail()).
  private assertActiveEmployer(contact: ContactEntity) {
    if (!this.contactsService.isEmployer(contact)) {
      throw new UnauthorizedException(NOT_AN_EMPLOYER);
    }

    if (contact.deactivatedAt !== null) {
      throw new UnauthorizedException('This account is not active');
    }
  }

  private async sendEmailLoginOtp(contactId: string, email: string) {
    const otp = randomInt(100000, 999999);
    const otpHash = await argon2.hash(otp.toString());

    const expiresAt = await this.getExpiresAt();

    await this.verificationTokensService.deleteAllForContact(
      contactId,
      VerificationTokenPurposeEnum.EMPLOYER_LOGIN,
    );

    const verificationToken = await this.verificationTokensService.create({
      contactId,
      tokenHash: otpHash,
      purpose: VerificationTokenPurposeEnum.EMPLOYER_LOGIN,
      used: false,
      expiresAt: expiresAt.toISOString(),
    });

    if (verificationToken) {
      const result = await this.emailSendingService.send({
        category: MailCategoryEnum.TRANSACTIONAL,
        to: [
          {
            email,
          },
        ],
        subject: 'Otp for verification',
        text: `Otp for verification: ${otp}`,
      });
      if (!result.messageId) {
        throw new InternalServerErrorException('Email not sent');
      }
    } else {
      throw new InternalServerErrorException('Verification token not created');
    }
  }

  private async getExpiresAt(): Promise<Date> {
    const otpExpirationMinutes = Number(
      await this.systemConfigService.findActiveValueByKey(
        'VERIFICATION_OTP_EXPIRY',
      ),
    );

    if (!otpExpirationMinutes) {
      this.logger.error('Please set VERIFICATION_OTP_EXPIRY');
      throw new InternalServerErrorException();
    }

    if (
      !Number.isSafeInteger(otpExpirationMinutes) ||
      otpExpirationMinutes < 0
    ) {
      this.logger.error('VERIFICATION_OTP_EXPIRY must be a positive integer');
      throw new InternalServerErrorException();
    }

    return addMinutes(new Date(), otpExpirationMinutes);
  }

  private async verifyContactPassword(dto: LoginDto): Promise<ContactEntity> {
    const contact = await this.contactsService.findOneByEmailForAuth(dto.email);

    // passwordHash is null for contacts created without credentials
    // (resume applicants, OAuth sign-ups) — those can never log in with a password.
    if (!contact?.passwordHash) {
      throw new UnauthorizedException(
        'This account does not have a password set up. Please sign in using your connected social account or set up a password first.',
      );
    }

    const isPasswordValid = await argon2.verify(
      contact.passwordHash,
      dto.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }
    if (contact.deactivatedAt !== null) {
      throw new UnauthorizedException(ACCOUNT_DEACTIVATED);
    }

    return contact;
  }

  // Issues only a new access token. The refresh token is not rotated and the
  // session's expiry is not extended, so a session ends JWT_REFRESH_EXPIRES_IN
  // after login no matter how active it is.
  private async refreshSession(
    refreshToken: string | undefined,
    subject: SessionSubject,
  ): Promise<AccessTokenOnly> {
    const payload = await this.verifyRefreshToken(refreshToken, subject);
    const session = await this.findActiveSession(payload);

    if (session.refreshTokenHash !== this.hashTokenId(payload.jti!)) {
      // A validly signed token for this session that is not the one issued
      // with it. Revoke the whole session so it cannot be used again.
      await this.revokeSession(session);
      throw new UnauthorizedException(INVALID_REFRESH_TOKEN);
    }

    const contact = await this.contactsService.findOneByIdForAuth(
      session.contactId,
    );

    if (
      !contact ||
      (subject === AuthSubjectEnum.EMPLOYER &&
        !this.contactsService.isEmployer(contact))
    ) {
      await this.revokeSession(session);
      throw new UnauthorizedException(INVALID_REFRESH_TOKEN);
    }
    if (contact.deactivatedAt !== null) {
      throw new UnauthorizedException(ACCOUNT_DEACTIVATED);
    }

    return {
      accessToken: await this.signAccessToken({
        sub: contact.contactId,
        type: subject,
      }),
    };
  }

  // Always succeeds — an invalid/expired token just means there is nothing
  // left to revoke.
  private async logoutSession(
    refreshToken: string | undefined,
    subject: SessionSubject,
  ): Promise<void> {
    try {
      const payload = await this.verifyRefreshToken(refreshToken, subject);
      const session = await this.findActiveSession(payload);

      if (session.refreshTokenHash === this.hashTokenId(payload.jti!)) {
        await this.revokeSession(session);
      }
    } catch (error) {
      if (!(error instanceof UnauthorizedException)) throw error;
    }
  }

  private async findOrCreateOauthContact(
    provider: OauthProviderEnum,
    profile: OauthProfile,
    subject: SessionSubject,
  ): Promise<ContactEntity> {
    if (!profile.email || !profile.emailVerified) {
      const providerName = OAUTH_PROVIDER_NAMES[provider] ?? provider;

      throw new UnauthorizedException(
        `Your ${providerName} account email must be verified to sign in`,
      );
    }

    const existing = await this.contactsService.findOneByEmailForAuth(
      profile.email,
    );

    if (existing) {
      const isEmailVerified = existing.emails?.[0]?.verifiedAt != null;

      if (!isEmailVerified && existing.passwordHash !== null) {
        throw new ConflictException(
          'An account with this email already exists. But it is not verified. Log in with your password to continue.',
        );
      }

      return existing;
    }

    const input = {
      firstName: profile.firstName,
      lastName: profile.lastName,
      email: profile.email,
    };

    return subject === AuthSubjectEnum.EMPLOYER
      ? this.contactsService.createEmployerContact(input)
      : this.contactsService.createApplicantContact(input);
  }

  private async createContactSession(
    contactId: string,
    subject: SessionSubject,
  ): Promise<AuthTokens> {
    const tokenId = this.createTokenId();

    const session = await this.sessionsService.create({
      contactId,
      refreshTokenHash: this.hashTokenId(tokenId),
      expiresAt: this.refreshExpiresAt(),
      revoked: false,
    });

    return this.signTokens(
      { sub: contactId, type: subject },
      { sid: session.sessionId, jti: tokenId },
    );
  }

  private async signTokens(
    accessPayload: AccessTokenPayload,
    refreshClaims: Pick<RefreshTokenPayload, 'sid' | 'jti'>,
  ): Promise<AuthTokens> {
    const refreshPayload: RefreshTokenPayload = {
      ...accessPayload,
      ...refreshClaims,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.signAccessToken(accessPayload),
      this.jwtService.signAsync(refreshPayload, {
        secret: env.JWT_REFRESH_SECRET,
        expiresIn: env.JWT_REFRESH_EXPIRES_IN,
      }),
    ]);

    return { accessToken, refreshToken };
  }

  private signAccessToken(accessPayload: AccessTokenPayload): Promise<string> {
    return this.jwtService.signAsync(accessPayload, {
      secret: env.JWT_ACCESS_SECRET,
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    });
  }

  private async verifyRefreshToken(
    refreshToken: string | undefined,
    type: AuthSubjectEnum,
  ): Promise<RefreshTokenPayload> {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is missing');
    }

    let payload: RefreshTokenPayload;

    try {
      payload = await this.jwtService.verifyAsync<RefreshTokenPayload>(
        refreshToken,
        { secret: env.JWT_REFRESH_SECRET },
      );
    } catch {
      throw new UnauthorizedException(INVALID_REFRESH_TOKEN);
    }

    if (payload.type !== type) {
      throw new UnauthorizedException(INVALID_REFRESH_TOKEN);
    }

    if (type !== AuthSubjectEnum.STAFF && (!payload.sid || !payload.jti)) {
      throw new UnauthorizedException(INVALID_REFRESH_TOKEN);
    }

    return payload;
  }

  private async findActiveSession(
    payload: RefreshTokenPayload,
  ): Promise<SessionEntity> {
    const session = await this.sessionsService.findByIdForAuth(payload.sid!);

    if (
      !session ||
      session.contactId !== payload.sub ||
      session.revokedAt !== null ||
      session.expiresAt.getTime() <= Date.now()
    ) {
      throw new UnauthorizedException(INVALID_REFRESH_TOKEN);
    }

    return session;
  }

  // Only ever called on a not-yet-revoked session: SessionsService.update
  // clears revokedAt when `revoked: true` is sent for an already revoked one.
  private async revokeSession(session: SessionEntity) {
    await this.sessionsService.update(session.sessionId, { revoked: true });
  }

  private createTokenId() {
    return randomBytes(32).toString('base64url');
  }

  private hashTokenId(tokenId: string) {
    return createHash('sha256').update(tokenId).digest('hex');
  }

  private refreshExpiresAt() {
    return new Date(Date.now() + env.JWT_REFRESH_EXPIRES_IN * 1000);
  }
}
