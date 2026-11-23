import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateSessionDto,
  FindSessionDto,
  UpdateSessionDto,
} from '@/auth/sessions/dto';
import { SessionRepository } from '@/auth/sessions/repository';

@Injectable()
export class SessionsService {
  constructor(private readonly sessionRepository: SessionRepository) {}

  async findAll(dto: FindSessionDto) {
    const [sessions, total] = await this.sessionRepository.findAll(dto);

    return {
      data: sessions,
      total,
    };
  }

  async findById(sessionId: string) {
    const session = await this.sessionRepository.findById(sessionId);

    if (!session) {
      throw new NotFoundException('Session not found');
    }

    return session;
  }

  // For AuthService token refresh/logout — returns null instead of throwing.
  async findByIdForAuth(sessionId: string) {
    return this.sessionRepository.findById(sessionId);
  }

  // Logs the contact out everywhere (contact and employer sessions alike),
  // e.g. after a password reset.
  async revokeAllForContact(contactId: string) {
    await this.sessionRepository.revokeAllForContact(contactId);
  }

  async create(dto: CreateSessionDto) {
    await this.checkExistingSession(dto.refreshTokenHash);

    const revokedAt = dto.revoked ? new Date() : null;

    return this.sessionRepository.create({
      ...dto,
      revokedAt,
    });
  }

  async update(sessionId: string, dto: UpdateSessionDto) {
    const session = await this.findById(sessionId);
    let revokedAt = session.revokedAt;

    if (
      dto.refreshTokenHash &&
      session.refreshTokenHash !== dto.refreshTokenHash
    ) {
      await this.checkExistingSession(dto.refreshTokenHash, sessionId);
    }

    if (dto.revoked !== undefined) {
      if (dto.revoked === true && session.revokedAt === null) {
        revokedAt = new Date();
      } else {
        revokedAt = null;
      }
    }

    return await this.sessionRepository.update(session, {
      ...dto,
      revokedAt,
    });
  }

  async delete(sessionId: string) {
    const session = await this.findById(sessionId);
    return await this.sessionRepository.delete(session);
  }

  async restore(sessionId: string) {
    const session = await this.sessionRepository.findById(sessionId, true);

    if (!session) {
      throw new NotFoundException('Session not found');
    }

    return await this.sessionRepository.restore(session);
  }

  // Helpers

  async checkExistingSession(refreshTokenHash: string, IgnoreId?: string) {
    const existingSession = await this.sessionRepository.exists(
      refreshTokenHash,
      IgnoreId,
    );

    if (existingSession) {
      throw new ConflictException(
        'Session already present with the same refresh token hash',
      );
    }
  }
}
