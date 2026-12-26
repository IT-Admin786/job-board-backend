import { createHash, randomBytes } from 'crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import argon2 from 'argon2';
import { addMinutes } from 'date-fns';

import { SignupContactDto } from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { EmailsService } from '@/auth/emails/service';
import { OauthAccountsService } from '@/auth/oauth-accounts/service';
import { SessionEntity } from '@/auth/sessions/entity';
import { SessionsService } from '@/auth/sessions/service';
import { StaffsService } from '@/auth/staffs/service';
import { VerificationTokensService } from '@/auth/verification-tokens/service';
import { env } from '@/env';
import {
  EMAIL_VERIFICATION_LINK_EXPIRY_CONFIG_KEY,
  PASSWORD_RESET_LINK_EXPIRY_CONFIG_KEY,
} from '@/shared/constants';
import {
  EmailLoginDto,
  ForgotPasswordDto,
  LoginDto,
  ResendEmailVerificationDto,
  ResetPasswordDto,
  VerifyEmailDto,
  VerifyEmailLoginDto,
} from '@/shared/modules/authentication/dto';
import {
  ContactEmailVerificationNotification,
  ContactPasswordResetNotification,
  LoginOtpNotification,
} from '@/shared/modules/authentication/notifications';
import {
  AccessTokenOnly,
  AccessTokenPayload,
  AuthSubjectEnum,
  AuthTokens,
  EmailVerificationTokenPayload,
  OauthProfile,
  PasswordResetTokenPayload,
  RefreshTokenPayload,
} from '@/shared/modules/authentication/type';
import { NotificationService } from '@/shared/modules/notification/notification.service';
import {
  OauthProviderEnum,
  VerificationTokenPurposeEnum,
} from '@/shared/types';
import { OtpService } from './otp.service';

const INVALID_CREDENTIALS = 'Invalid email or password';
const ACCOUNT_DEACTIVATED = 'Account is Deactivated';
const INVALID_REFRESH_TOKEN = 'Invalid or expired refresh token';
const NOT_AN_EMPLOYER = 'This account is not an employer account';
const INCORRECT_OTP = 'Incorrect email or otp';
const INVALID_VERIFICATION_LINK =
  'This verification link is invalid or has expired, please request a new one';
const EMAIL_ALREADY_VERIFIED = 'Email is already verified';
const INVALID_PASSWORD_RESET_LINK =
  'This password reset link is invalid or has expired, please request a new one';

// Subjects whose tokens are backed by a row in auth.sessions.
type SessionSubject = AuthSubjectEnum.CONTACT | AuthSubjectEnum.EMPLOYER;

// A session refresh token always carries sid and jti (see
// verifySessionRefreshToken()).
type SessionRefreshTokenPayload = RefreshTokenPayload & {
  sid: string;
  jti: string;
};

// A link token's claims as decoded, before they are checked. They are typed
// loosely on purpose: a signed token can still carry any value.
// Claim values are unknown until checked: a correctly signed token can still
// carry a non-string claim (e.g. email: false).
type UncheckedLinkTokenPayload = Partial<
  Record<'sub' | 'email' | 'purpose' | 'jti', unknown>
>;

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
    private readonly notificationService: NotificationService,
    private readonly otpService: OtpService,
    private readonly emailService: EmailsService,
  ) {}

  async staffLogin(dto: LoginDto): Promise<AuthTokens> {
    const staff = await this.staffsService.findOneByEmailForAuth(dto.email);

    if (staff === null) {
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

    if (staff === null) {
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

  // Used by the JWT auth guards to replace an expired access token from the
  // refresh-token cookie; same checks as the subject's refresh endpoint.
  async refreshAccessToken(
    subject: AuthSubjectEnum,
    refreshToken: string | undefined,
  ): Promise<AccessTokenOnly> {
    switch (subject) {
      case AuthSubjectEnum.STAFF:
        return this.staffRefresh(refreshToken);
      case AuthSubjectEnum.CONTACT:
        return this.contactRefresh(refreshToken);
      case AuthSubjectEnum.EMPLOYER:
        return this.employerRefresh(refreshToken);
    }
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

  // Candidate sign-up: creates the contact, emails it a verification link and
  // logs it in. A link that can't be sent doesn't undo the sign-up - the
  // account already exists, so the error is logged and the candidate can ask
  // for a new link with contactResendEmailVerification().
  async contactSignup(dto: SignupContactDto): Promise<AuthTokens> {
    const contact = await this.contactsService.signupCandidate(dto);

    try {
      await this.sendEmailVerificationLink(contact, dto.email);
    } catch (error) {
      this.logger.error(
        `Verification link not sent for contact ${contact.contactId}`,
        error instanceof Error ? error.stack : error,
      );
    }

    return this.createContactSession(
      contact.contactId,
      AuthSubjectEnum.CONTACT,
    );
  }

  // Verifies the email inside the link's signed token. No login is needed:
  // the token itself says which contact and which email it was issued for.
  // The email must still belong to that contact, and each link works once.
  async contactVerifyEmail(dto: VerifyEmailDto) {
    const payload = await this.verifyEmailVerificationToken(dto.token);

    const contact = await this.contactsService.findOneByIdForAuth(payload.sub);
    if (contact === null || contact.deactivatedAt !== null) {
      throw new BadRequestException(INVALID_VERIFICATION_LINK);
    }

    const email = this.findContactEmail(contact, payload.email);
    if (email === undefined) {
      throw new BadRequestException(INVALID_VERIFICATION_LINK);
    }

    if (email.verifiedAt !== null) {
      throw new BadRequestException(EMAIL_ALREADY_VERIFIED);
    }

    const isConsumed = await this.verificationTokensService.consume(
      this.hashTokenId(payload.jti),
      VerificationTokenPurposeEnum.EMAIL_VERIFICATION,
    );
    if (!isConsumed) {
      throw new BadRequestException(INVALID_VERIFICATION_LINK);
    }

    await this.emailService.update(email.emailId, { verified: true });
  }

  // Emails a new verification link to the given email, which must be one of
  // the logged in contact's unverified emails. At most one link per
  // contact in each resend cooldown (see OtpService). Earlier links stay
  // valid until they expire - each one can only verify its own email.
  async contactResendEmailVerification(
    contactId: string,
    dto: ResendEmailVerificationDto,
  ) {
    const contact = await this.contactsService.findOneByIdForAuth(contactId);
    const email =
      contact === null ? undefined : this.findContactEmail(contact, dto.email);

    if (contact === null || email === undefined) {
      throw new BadRequestException(
        'This email does not belong to your account',
      );
    }

    if (email.verifiedAt !== null) {
      throw new BadRequestException(EMAIL_ALREADY_VERIFIED);
    }

    await this.otpService.assertResendCooldown(
      contactId,
      VerificationTokenPurposeEnum.EMAIL_VERIFICATION,
    );

    await this.sendEmailVerificationLink(contact, email.email);
  }

  // Passwordless login: emails a one-time code to the given email. Same rules
  // as employerEmailLogin() - unknown, deactivated or cooling-down requests are
  // skipped silently, so the response never tells whether the email has an
  // account. No account is created here; that is contactSignup().
  async contactEmailLogin(dto: EmailLoginDto) {
    const contact = await this.contactsService.findOneByEmailForAuth(dto.email);

    if (contact === null || contact.deactivatedAt !== null) {
      return;
    }

    await this.sendLoginOtp(
      contact.contactId,
      dto.email,
      VerificationTokenPurposeEnum.CONTACT_LOGIN,
    );
  }

  // Same as contactEmailLogin(), which already enforces the cooldown.
  async contactResendEmailLoginOtp(dto: EmailLoginDto) {
    return this.contactEmailLogin(dto);
  }

  // Checks the code sent to that email, marks the email verified (receiving
  // the code proves the contact owns it) and logs the contact in. The code is
  // invalidated after too many wrong guesses.
  async contactVerifyEmailLogin(dto: VerifyEmailLoginDto): Promise<AuthTokens> {
    const contact = await this.contactsService.findOneByEmailForAuth(dto.email);
    const email =
      contact === null ? undefined : this.findContactEmail(contact, dto.email);

    if (
      contact === null ||
      email === undefined ||
      contact.deactivatedAt !== null
    ) {
      throw new BadRequestException(INCORRECT_OTP);
    }

    await this.otpService.verify(
      contact.contactId,
      VerificationTokenPurposeEnum.CONTACT_LOGIN,
      dto.email,
      dto.otp,
      INCORRECT_OTP,
    );

    if (email.verifiedAt === null) {
      await this.emailService.update(email.emailId, { verified: true });
    }

    return this.createContactSession(
      contact.contactId,
      AuthSubjectEnum.CONTACT,
    );
  }

  // Emails a password reset link to the given email. Unknown, deactivated or
  // cooling-down requests are skipped silently, so the response never tells
  // whether the email has an account. Contacts without a password (resume
  // applicants, OAuth sign-ups) get a link too - it is how they set one.
  // A new link replaces any earlier unused one.
  async contactForgotPassword(dto: ForgotPasswordDto) {
    // Checked before the lookup: a misconfigured server must fail the same
    // way for every email, or the 500 would reveal which ones have accounts.
    const config = await this.getPasswordResetConfig();

    const contact = await this.contactsService.findOneByEmailForAuth(dto.email);
    const email =
      contact === null ? undefined : this.findContactEmail(contact, dto.email);

    if (
      contact === null ||
      email === undefined ||
      contact.deactivatedAt !== null
    ) {
      return;
    }

    if (
      await this.otpService.isInResendCooldown(
        contact.contactId,
        VerificationTokenPurposeEnum.PASSWORD_RESET,
      )
    ) {
      return;
    }

    await this.verificationTokensService.deleteAllForContact(
      contact.contactId,
      VerificationTokenPurposeEnum.PASSWORD_RESET,
    );

    await this.sendPasswordResetLink(contact, email.email, config);
  }

  // Sets the new password from the link's signed token. No login is needed:
  // the token says which contact and which email it was issued for. The
  // email must still belong to that contact, and each link works once.
  // Receiving the link proves the contact owns the email, so it is marked
  // verified. Every session is revoked, so anyone holding the old password's
  // tokens is logged out; the contact logs in again with the new password.
  async contactResetPassword(dto: ResetPasswordDto) {
    const payload = await this.verifyPasswordResetToken(dto.token);

    const contact = await this.contactsService.findOneByIdForAuth(payload.sub);
    if (contact === null || contact.deactivatedAt !== null) {
      throw new BadRequestException(INVALID_PASSWORD_RESET_LINK);
    }

    const email = this.findContactEmail(contact, payload.email);
    if (email === undefined) {
      throw new BadRequestException(INVALID_PASSWORD_RESET_LINK);
    }

    const isConsumed = await this.verificationTokensService.consume(
      this.hashTokenId(payload.jti),
      VerificationTokenPurposeEnum.PASSWORD_RESET,
    );
    if (!isConsumed) {
      throw new BadRequestException(INVALID_PASSWORD_RESET_LINK);
    }

    const isUpdated = await this.contactsService.updatePassword(
      contact.contactId,
      dto.password,
      email.email,
    );
    if (!isUpdated) {
      throw new BadRequestException(INVALID_PASSWORD_RESET_LINK);
    }

    if (email.verifiedAt === null) {
      await this.emailService.update(email.emailId, { verified: true });
    }

    await this.sessionsService.revokeAllForContact(contact.contactId);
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
  // Emails a one-time login code. A new code is sent at most once in each
  // resend cooldown (see OtpService), and it replaces any earlier unused
  // code. A request inside the cooldown is skipped silently, so the response never
  // tells whether the email has an account.
  async employerEmailLogin(dto: EmailLoginDto) {
    const contact = await this.contactsService.findByEmail(dto.email);

    if (contact === null) {
      return;
    }

    this.assertActiveEmployer(contact);

    await this.sendLoginOtp(
      contact.contactId,
      dto.email,
      VerificationTokenPurposeEnum.EMPLOYER_LOGIN,
    );
  }

  // Same as employerEmailLogin(), which already enforces the cooldown.
  async employerResendEmailLoginOtp(dto: EmailLoginDto) {
    return this.employerEmailLogin(dto);
  }

  // The code is invalidated after too many wrong guesses.
  async verifyEmailLoginOtp(dto: VerifyEmailLoginDto) {
    const contact = await this.contactsService.findByEmail(dto.email);

    if (contact === null) {
      throw new BadRequestException(INCORRECT_OTP);
    }

    this.assertActiveEmployer(contact);

    await this.otpService.verify(
      contact.contactId,
      VerificationTokenPurposeEnum.EMPLOYER_LOGIN,
      dto.email,
      dto.otp,
      INCORRECT_OTP,
    );

    const email = await this.emailService.findOneByEmail(dto.email);
    await this.emailService.update(email.emailId, { verified: true });

    return this.createContactSession(
      contact.contactId,
      AuthSubjectEnum.EMPLOYER,
    );
  }

  async employerLogin(dto: LoginDto): Promise<AuthTokens> {
    const { contactId } = await this.verifyContactPassword(dto);
    const contact = await this.contactsService.findOneByIdForAuth(contactId);

    if (contact === null || !this.contactsService.isEmployer(contact)) {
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

    if (contactId === undefined) {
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

    if (contact === null) {
      throw new UnauthorizedException('This account is not active');
    }

    if (contact.deactivatedAt !== null) {
      throw new UnauthorizedException(ACCOUNT_DEACTIVATED);
    }

    // No-op when the contact already has the employer role.
    if (subject === AuthSubjectEnum.EMPLOYER) {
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

  // Case-insensitive, like the email uniqueness and login checks. Expects the
  // contact to be loaded with its emails (e.g. findOneByIdForAuth()).
  private findContactEmail(contact: ContactEntity, email: string) {
    const normalizedEmail = email.toLowerCase();

    return contact.emails?.find(
      (contactEmail) => contactEmail.email.toLowerCase() === normalizedEmail,
    );
  }

  // Replaces any earlier unused code, unless the last one is still inside the
  // resend cooldown - then nothing is sent (see employerEmailLogin()). Queued
  // through the notification module, so a mail provider failure is retried
  // there instead of failing the request.
  private async sendLoginOtp(
    contactId: string,
    email: string,
    purpose: VerificationTokenPurposeEnum,
  ) {
    if (await this.otpService.isInResendCooldown(contactId, purpose)) {
      return;
    }

    const otp = await this.otpService.create(contactId, purpose, email);

    await this.notificationService.send(
      { contactId, email },
      new LoginOtpNotification(otp),
    );
  }

  // The link carries a signed token holding the contact id and the email, so
  // it can only verify that email. Only the hash of its jti is stored.
  private async sendEmailVerificationLink(
    contact: ContactEntity,
    email: string,
  ) {
    const { secret, url } = this.getEmailVerificationConfig();
    const expiryMinutes = await this.otpService.getExpiryMinutes(
      EMAIL_VERIFICATION_LINK_EXPIRY_CONFIG_KEY,
    );
    const tokenId = this.createTokenId();

    await this.verificationTokensService.create({
      contactId: contact.contactId,
      tokenHash: this.hashTokenId(tokenId),
      purpose: VerificationTokenPurposeEnum.EMAIL_VERIFICATION,
      used: false,
      expiresAt: addMinutes(new Date(), expiryMinutes).toISOString(),
    });

    const payload: EmailVerificationTokenPayload = {
      sub: contact.contactId,
      email,
      purpose: VerificationTokenPurposeEnum.EMAIL_VERIFICATION,
      jti: tokenId,
    };
    const token = await this.jwtService.signAsync(payload, {
      secret,
      expiresIn: expiryMinutes * 60,
    });

    const verifyUrl = new URL(url);
    verifyUrl.searchParams.set('token', token);

    await this.notificationService.send(
      { contactId: contact.contactId, email, name: contact.firstName },
      new ContactEmailVerificationNotification(
        verifyUrl.toString(),
        expiryMinutes,
      ),
    );
  }

  private async verifyEmailVerificationToken(
    token: string,
  ): Promise<EmailVerificationTokenPayload> {
    const { secret } = this.getEmailVerificationConfig();
    let payload: UncheckedLinkTokenPayload;

    try {
      payload = await this.jwtService.verifyAsync<UncheckedLinkTokenPayload>(
        token,
        { secret },
      );
    } catch {
      throw new BadRequestException(INVALID_VERIFICATION_LINK);
    }

    if (
      payload.purpose !== VerificationTokenPurposeEnum.EMAIL_VERIFICATION ||
      !this.hasText(payload.sub) ||
      !this.hasText(payload.email) ||
      !this.hasText(payload.jti)
    ) {
      throw new BadRequestException(INVALID_VERIFICATION_LINK);
    }

    return {
      sub: payload.sub,
      email: payload.email,
      purpose: VerificationTokenPurposeEnum.EMAIL_VERIFICATION,
      jti: payload.jti,
    };
  }

  private getEmailVerificationConfig() {
    const secret = env.EMAIL_VERIFICATION_SECRET;
    const url = env.CANDIDATE_VERIFY_EMAIL_URL;

    if (!this.hasText(secret) || !this.hasText(url)) {
      this.logger.error(
        'Set EMAIL_VERIFICATION_SECRET and CANDIDATE_VERIFY_EMAIL_URL to send and verify email verification links',
      );
      throw new InternalServerErrorException();
    }

    return { secret, url };
  }

  // Same shape as sendEmailVerificationLink(): a signed token holding the
  // contact id and the email, with only the hash of its jti stored.
  private async sendPasswordResetLink(
    contact: ContactEntity,
    email: string,
    {
      secret,
      url,
      expiryMinutes,
    }: { secret: string; url: string; expiryMinutes: number },
  ) {
    const tokenId = this.createTokenId();

    await this.verificationTokensService.create({
      contactId: contact.contactId,
      tokenHash: this.hashTokenId(tokenId),
      purpose: VerificationTokenPurposeEnum.PASSWORD_RESET,
      used: false,
      expiresAt: addMinutes(new Date(), expiryMinutes).toISOString(),
    });

    const payload: PasswordResetTokenPayload = {
      sub: contact.contactId,
      email,
      purpose: VerificationTokenPurposeEnum.PASSWORD_RESET,
      jti: tokenId,
    };
    const token = await this.jwtService.signAsync(payload, {
      secret,
      expiresIn: expiryMinutes * 60,
    });

    const resetUrl = new URL(url);
    resetUrl.searchParams.set('token', token);

    await this.notificationService.send(
      { contactId: contact.contactId, email, name: contact.firstName },
      new ContactPasswordResetNotification(resetUrl.toString(), expiryMinutes),
    );
  }

  private async verifyPasswordResetToken(
    token: string,
  ): Promise<PasswordResetTokenPayload> {
    const { secret } = this.getPasswordResetSecrets();
    let payload: UncheckedLinkTokenPayload;

    try {
      payload = await this.jwtService.verifyAsync<UncheckedLinkTokenPayload>(
        token,
        { secret },
      );
    } catch {
      throw new BadRequestException(INVALID_PASSWORD_RESET_LINK);
    }

    if (
      payload.purpose !== VerificationTokenPurposeEnum.PASSWORD_RESET ||
      !this.hasText(payload.sub) ||
      !this.hasText(payload.email) ||
      !this.hasText(payload.jti)
    ) {
      throw new BadRequestException(INVALID_PASSWORD_RESET_LINK);
    }

    return {
      sub: payload.sub,
      email: payload.email,
      purpose: VerificationTokenPurposeEnum.PASSWORD_RESET,
      jti: payload.jti,
    };
  }

  // Everything needed to send a link: the env settings and the expiry from
  // system config. Read up front by contactForgotPassword(), so a
  // misconfiguration fails before the email lookup.
  private async getPasswordResetConfig() {
    const { secret, url } = this.getPasswordResetSecrets();
    const expiryMinutes = await this.otpService.getExpiryMinutes(
      PASSWORD_RESET_LINK_EXPIRY_CONFIG_KEY,
    );

    return { secret, url, expiryMinutes };
  }

  private getPasswordResetSecrets() {
    const secret = env.PASSWORD_RESET_SECRET;
    const url = env.CANDIDATE_RESET_PASSWORD_URL;

    if (!this.hasText(secret) || !this.hasText(url)) {
      this.logger.error(
        'Set PASSWORD_RESET_SECRET and CANDIDATE_RESET_PASSWORD_URL to send and use password reset links',
      );
      throw new InternalServerErrorException();
    }

    return { secret, url };
  }

  private async verifyContactPassword(dto: LoginDto): Promise<ContactEntity> {
    const contact = await this.contactsService.findOneByEmailForAuth(dto.email);

    // passwordHash is null for contacts created without credentials
    // (resume applicants, OAuth sign-ups) — those can never log in with a password.
    if (contact === null || !this.hasText(contact.passwordHash)) {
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
    const payload = await this.verifySessionRefreshToken(refreshToken, subject);
    const session = await this.findActiveSession(payload);

    if (session.refreshTokenHash !== this.hashTokenId(payload.jti)) {
      // A validly signed token for this session that is not the one issued
      // with it. Revoke the whole session so it cannot be used again.
      await this.revokeSession(session);
      throw new UnauthorizedException(INVALID_REFRESH_TOKEN);
    }

    const contact = await this.contactsService.findOneByIdForAuth(
      session.contactId,
    );

    if (
      contact === null ||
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
      const payload = await this.verifySessionRefreshToken(
        refreshToken,
        subject,
      );
      const session = await this.findActiveSession(payload);

      if (session.refreshTokenHash === this.hashTokenId(payload.jti)) {
        await this.revokeSession(session);
      }
    } catch (error) {
      if (!(error instanceof UnauthorizedException)) {
        throw error;
      }
    }
  }

  private async findOrCreateOauthContact(
    provider: OauthProviderEnum,
    profile: OauthProfile,
    subject: SessionSubject,
  ): Promise<ContactEntity> {
    if (!this.hasText(profile.email) || !profile.emailVerified) {
      const providerName = OAUTH_PROVIDER_NAMES[provider] ?? provider;

      throw new UnauthorizedException(
        `Your ${providerName} account email must be verified to sign in`,
      );
    }

    const existing = await this.contactsService.findOneByEmailForAuth(
      profile.email,
    );

    if (existing !== null) {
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
    if (!this.hasText(refreshToken)) {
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

    return payload;
  }

  // Contact and employer refresh tokens are tied to a session row, so they
  // must carry its id (sid) and their own id (jti).
  private async verifySessionRefreshToken(
    refreshToken: string | undefined,
    subject: SessionSubject,
  ): Promise<SessionRefreshTokenPayload> {
    const payload = await this.verifyRefreshToken(refreshToken, subject);
    const { sid, jti } = payload;

    if (!this.hasText(sid) || !this.hasText(jti)) {
      throw new UnauthorizedException(INVALID_REFRESH_TOKEN);
    }

    return { ...payload, sid, jti };
  }

  private async findActiveSession(
    payload: SessionRefreshTokenPayload,
  ): Promise<SessionEntity> {
    const session = await this.sessionsService.findByIdForAuth(payload.sid);

    if (
      session === null ||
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

  // For values that come from outside (env, JWT payloads, OAuth profiles):
  // only a non-empty string counts as set. Checks the runtime type, so a
  // non-string claim (false, 0, an object) is rejected too.
  private hasText(value: unknown): value is string {
    return typeof value === 'string' && value.length > 0;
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
