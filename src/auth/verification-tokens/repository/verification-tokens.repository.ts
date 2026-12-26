import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { subDays, subMinutes } from 'date-fns';
import { EntityManager, IsNull, MoreThan, Not, Repository } from 'typeorm';
import z from 'zod';

import { FindVerificationTokenDto } from '@/auth/verification-tokens/dto';
import { VerificationTokenEntity } from '@/auth/verification-tokens/entity';
import {
  TokenLimitExceeded,
  TokenLimits,
  VerificationTokenCreate,
  VerificationTokenUpdate,
} from '@/auth/verification-tokens/types';
import { VerificationTokenPurposeEnum } from '@/shared/types';
import { applyBooleanQueryFilter, debugLog, paginate } from '@/shared/utils';

@Injectable()
export class VerificationTokenRepository {
  constructor(
    @InjectRepository(VerificationTokenEntity, 'postgres')
    private readonly repository: Repository<VerificationTokenEntity>,
  ) {}

  async findAll(dto: FindVerificationTokenDto) {
    const queryBuilder =
      this.repository.createQueryBuilder('verificationTokens');

    if (dto.contactId !== undefined) {
      queryBuilder.andWhere('verificationTokens.contactId = :contactId', {
        contactId: dto.contactId,
      });
    }

    if (dto.purpose !== undefined) {
      queryBuilder.andWhere('verificationTokens.purpose = :purpose', {
        purpose: dto.purpose,
      });
    }

    applyBooleanQueryFilter(
      queryBuilder,
      'verificationTokens.usedAt IS NOT NULL',
      'verificationTokens.usedAt IS NULL',
      dto.used,
    );

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return await queryBuilder.getManyAndCount();
  }

  // Latest token for the contact/purpose. createdAt is select: false on
  // BaseEntity, so it's added explicitly for the OTP resend cooldown.
  async findLatest(dto: FindVerificationTokenDto) {
    return this.repository
      .createQueryBuilder('verificationTokens')
      .addSelect('verificationTokens.createdAt')
      .where('verificationTokens.contactId = :contactId', {
        contactId: dto.contactId,
      })
      .andWhere('verificationTokens.purpose = :purpose', {
        purpose: dto.purpose,
      })
      .orderBy('verificationTokens.createdAt', 'DESC')
      .getOne();
  }

  // Increments in the database and returns the new count, so concurrent
  // attempts can't all read the same stale value.
  async incrementFailedAttempts(verificationToken: VerificationTokenEntity) {
    const result = await this.repository
      .createQueryBuilder()
      .update()
      .set({ failedAttempts: () => 'failed_attempts + 1' })
      .where('verification_token_id = :verificationTokenId', {
        verificationTokenId: verificationToken.verificationTokenId,
      })
      .returning('failed_attempts')
      .execute();

    const failedAttemptsSchema = z
      .array(
        z.object({
          failed_attempts: z.number().optional(),
        }),
      )
      .min(1);

    const { data, success, error } = failedAttemptsSchema.safeParse(result.raw);

    if (!success) {
      debugLog.error(`Failed Attemps parse failed, ERROR: ${error}`);

      throw new InternalServerErrorException();
    }

    const failedAttempts = data[0].failed_attempts;

    if (failedAttempts === undefined) {
      debugLog.error('Failed attempts is not defined');

      throw new InternalServerErrorException();
    }

    return failedAttempts;
  }

  async deleteAllForContact(
    contactId: string,
    purpose: VerificationTokenPurposeEnum,
  ) {
    return this.repository.softDelete({
      contactId,
      purpose,
      deletedAt: IsNull(),
    });
  }

  // Soft-deletes the live token with this hash and purpose in one statement,
  // so two concurrent requests can't both use it. True when it was live.
  async consume(
    tokenHash: string,
    purpose: VerificationTokenPurposeEnum,
    manager?: EntityManager,
  ) {
    const result = await (
      manager?.getRepository(VerificationTokenEntity) ?? this.repository
    ).softDelete({
      tokenHash,
      purpose,
      deletedAt: IsNull(),
    });

    return (result.affected ?? 0) > 0;
  }

  // Removes the row, so the token doesn't count towards the limits of
  // replaceWithinLimits().
  async discard(tokenHash: string, purpose: VerificationTokenPurposeEnum) {
    await this.repository.delete({ tokenHash, purpose });
  }

  async exists(tokenHash: string, ignoreId?: string) {
    return this.repository.exists({
      where: {
        tokenHash,
        ...(ignoreId !== undefined && {
          verificationTokenId: Not(ignoreId),
        }),
      },
    });
  }

  async findById(verificationTokenId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: { verificationTokenId },
      withDeleted,
    });
  }

  // createdAt is set here, not by the database, so it can be compared with
  // the server's clock when the two run in different time zones (the column
  // has no zone).
  async create(dto: VerificationTokenCreate) {
    const newVerificationToken = this.repository.create({
      ...dto,
      createdAt: new Date(),
    });
    return await this.repository.save(newVerificationToken);
  }

  // Replaces the contact's live token for the purpose, unless that goes over
  // a limit; returns the one exceeded, or null. Used and invalidated tokens
  // count too. Requests of one contact run one after another, so concurrent
  // ones can't all pass.
  async replaceWithinLimits(
    dto: VerificationTokenCreate,
    { cooldownMinutes, dailyMax }: TokenLimits,
  ): Promise<TokenLimitExceeded | null> {
    const { contactId, purpose } = dto;

    return this.repository.manager.transaction(async (manager) => {
      await manager.query(
        'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
        [`${purpose}:${contactId}`],
      );

      const repository = manager.getRepository(VerificationTokenEntity);
      const now = new Date();
      const countSince = (since: Date) =>
        repository.count({
          where: { contactId, purpose, createdAt: MoreThan(since) },
          withDeleted: true,
        });

      if ((await countSince(subMinutes(now, cooldownMinutes))) > 0) {
        return 'cooldown';
      }

      if ((await countSince(subDays(now, 1))) >= dailyMax) {
        return 'daily';
      }

      await repository.softDelete({
        contactId,
        purpose,
        deletedAt: IsNull(),
      });
      await repository.insert({ ...dto, createdAt: now });

      return null;
    });
  }

  async update(
    verificationToken: VerificationTokenEntity,
    dto: VerificationTokenUpdate,
  ) {
    this.repository.merge(verificationToken, dto);
    return this.repository.save(verificationToken);
  }

  async delete(verificationToken: VerificationTokenEntity) {
    verificationToken.deletedAt = new Date();
    return this.repository.save(verificationToken);
  }

  async restore(verificationToken: VerificationTokenEntity) {
    verificationToken.deletedAt = null;
    return this.repository.save(verificationToken);
  }
}
