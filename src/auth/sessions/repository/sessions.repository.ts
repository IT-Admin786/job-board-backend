import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';

import { FindSessionDto } from '@/auth/sessions/dto';
import { SessionEntity } from '@/auth/sessions/entity';
import { SessionCreate, SessionUpdate } from '@/auth/sessions/types';
import { applyBooleanQueryFilter, paginate } from '@/shared/utils';

@Injectable()
export class SessionRepository {
  constructor(
    @InjectRepository(SessionEntity, 'postgres')
    private readonly repository: Repository<SessionEntity>,
  ) {}

  async findAll(dto: FindSessionDto) {
    const queryBuilder = this.repository.createQueryBuilder('sessions');

    if (dto.contactId) {
      queryBuilder.andWhere('sessions.contactId = :contactId', {
        contactId: dto.contactId,
      });
    }

    applyBooleanQueryFilter(
      queryBuilder,
      'sessions.revokedAt IS NOT NULL',
      'sessions.revokedAt IS NULL',
      dto.revoked,
    );

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return await queryBuilder.getManyAndCount();
  }

  async exists(refreshTokenHash: string, ignoreId?: string) {
    return this.repository.exists({
      where: {
        refreshTokenHash,
        ...(ignoreId && {
          sessionId: Not(ignoreId),
        }),
      },
    });
  }

  async findById(sessionId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: { sessionId },
      withDeleted,
    });
  }

  async create(dto: SessionCreate) {
    const newSession = this.repository.create(dto);
    return await this.repository.save(newSession);
  }

  async update(sessions: SessionEntity, dto: SessionUpdate) {
    this.repository.merge(sessions, dto);
    return this.repository.save(sessions);
  }

  // Revokes every not-yet-revoked session of the contact in one statement.
  async revokeAllForContact(contactId: string) {
    return this.repository.update(
      { contactId, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  async delete(sessions: SessionEntity) {
    sessions.deletedAt = new Date();
    return this.repository.save(sessions);
  }

  async restore(sessions: SessionEntity) {
    sessions.deletedAt = null;
    return this.repository.save(sessions);
  }
}
