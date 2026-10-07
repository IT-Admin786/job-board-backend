import { createHash, randomBytes } from 'crypto';
import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import argon2 from 'argon2';

import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { OauthAccountsService } from '@/auth/oauth-accounts/service';
import { SessionEntity } from '@/auth/sessions/entity';
import { SessionsService } from '@/auth/sessions/service';
import { StaffsService } from '@/auth/staffs/service';
import { env } from '@/env';
import { LoginDto } from '@/shared/modules/authentication/dto';
import {
  AccessTokenPayload,
  AuthSubjectEnum,
  AuthTokens,
  OauthProfile,
  RefreshTokenPayload,
} from '@/shared/modules/authentication/type';
import { OauthProviderEnum } from '@/shared/types';

const INVALID_CREDENTIALS = 'Invalid email or password';
const INVALID_REFRESH_TOKEN = 'Invalid or expired refresh token';

const OAUTH_PROVIDER_NAMES: Partial<Record<OauthProviderEnum, string>> = {
  [OauthProviderEnum.GOOGLE]: 'Google',
  [OauthProviderEnum.LINKEDIN]: 'LinkedIn',
};

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly staffsService: StaffsService,
    private readonly contactsService: ContactsService,
    private readonly sessionsService: SessionsService,
    private readonly oauthAccountsService: OauthAccountsService,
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

    if (!isPasswordValid || staff.deactivatedAt !== null) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    return this.signTokens(
      { sub: staff.staffId, type: AuthSubjectEnum.STAFF },
      {},
    );
  }

  async staffRefresh(refreshToken: string | undefined): Promise<AuthTokens> {
    const payload = await this.verifyRefreshToken(
      refreshToken,
      AuthSubjectEnum.STAFF,
    );

    const staff = await this.staffsService.findOneByIdForAuth(payload.sub);

    if (!staff || staff.deactivatedAt !== null) {
      throw new UnauthorizedException(INVALID_REFRESH_TOKEN);
    }

    return this.signTokens(
      { sub: staff.staffId, type: AuthSubjectEnum.STAFF },
      {},
    );
  }

  // Contacts — JWT + OAuth (Google, LinkedIn). Each login creates a row in
  // auth.sessions; the refresh token is rotated on every refresh and the
  // session is revoked on logout or when an already-rotated refresh token
  // is replayed.

  async contactLogin(dto: LoginDto): Promise<AuthTokens> {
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

    if (!isPasswordValid || contact.deactivatedAt !== null) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    return this.createContactSession(contact.contactId);
  }

  async contactRefresh(refreshToken: string | undefined): Promise<AuthTokens> {
    const payload = await this.verifyRefreshToken(
      refreshToken,
      AuthSubjectEnum.CONTACT,
    );
    const session = await this.findActiveSession(payload);

    if (session.refreshTokenHash !== this.hashTokenId(payload.jti!)) {
      // A validly signed token for this session that is no longer the
      // current one: it was already rotated, so someone is replaying it.
      // Revoke the whole session so neither copy can be used again.
      await this.revokeSession(session);
      throw new UnauthorizedException(INVALID_REFRESH_TOKEN);
    }

    const contact = await this.contactsService.findOneByIdForAuth(
      session.contactId,
    );

    if (!contact || contact.deactivatedAt !== null) {
      await this.revokeSession(session);
      throw new UnauthorizedException(INVALID_REFRESH_TOKEN);
    }

    const tokenId = this.createTokenId();

    await this.sessionsService.update(session.sessionId, {
      refreshTokenHash: this.hashTokenId(tokenId),
      expiresAt: this.refreshExpiresAt(),
    });

    return this.signTokens(
      { sub: contact.contactId, type: AuthSubjectEnum.CONTACT },
      { sid: session.sessionId, jti: tokenId },
    );
  }

  // Always succeeds — an invalid/expired token just means there is nothing
  // left to revoke.
  async contactLogout(refreshToken: string | undefined): Promise<void> {
    try {
      const payload = await this.verifyRefreshToken(
        refreshToken,
        AuthSubjectEnum.CONTACT,
      );
      const session = await this.findActiveSession(payload);

      if (session.refreshTokenHash === this.hashTokenId(payload.jti!)) {
        await this.revokeSession(session);
      }
    } catch (error) {
      if (!(error instanceof UnauthorizedException)) throw error;
    }
  }

  // Same flow for every provider:
  // 1. Provider account already linked → log in as that contact.
  // 2. Else, a contact already owns this (provider-verified) email → link
  //    it. Only when that contact can't have been set up by someone else to
  //    hijack the OAuth sign-in: either the email is verified on our side
  //    or the contact has no password.
  // 3. Else → sign up a new contact (applicant role, no password).
  async oauthLogin(
    provider: OauthProviderEnum,
    profile: OauthProfile,
  ): Promise<AuthTokens> {
    const linkedAccount =
      await this.oauthAccountsService.findByProviderUserIdForAuth(
        provider,
        profile.providerUserId,
      );

    let contactId = linkedAccount?.contactId;

    if (!contactId) {
      const contact = await this.findOrCreateOauthContact(provider, profile);
      contactId = contact.contactId;

      await this.oauthAccountsService.create({
        contactId,
        provider,
        providerUserId: profile.providerUserId,
      });
    }

    const contact = await this.contactsService.findOneByIdForAuth(contactId);

    if (!contact || contact.deactivatedAt !== null) {
      throw new UnauthorizedException('This account is not active');
    }

    return this.createContactSession(contact.contactId);
  }

  // Helpers

  private async findOrCreateOauthContact(
    provider: OauthProviderEnum,
    profile: OauthProfile,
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

    return this.contactsService.createApplicantContact({
      firstName: profile.firstName,
      lastName: profile.lastName,
      email: profile.email,
    });
  }

  private async createContactSession(contactId: string): Promise<AuthTokens> {
    const tokenId = this.createTokenId();

    const session = await this.sessionsService.create({
      contactId,
      refreshTokenHash: this.hashTokenId(tokenId),
      expiresAt: this.refreshExpiresAt(),
      revoked: false,
    });

    return this.signTokens(
      { sub: contactId, type: AuthSubjectEnum.CONTACT },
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
      this.jwtService.signAsync(accessPayload, {
        secret: env.JWT_ACCESS_SECRET,
        expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      }),
      this.jwtService.signAsync(refreshPayload, {
        secret: env.JWT_REFRESH_SECRET,
        expiresIn: env.JWT_REFRESH_EXPIRES_IN,
      }),
    ]);

    return { accessToken, refreshToken };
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

    if (type === AuthSubjectEnum.CONTACT && (!payload.sid || !payload.jti)) {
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
