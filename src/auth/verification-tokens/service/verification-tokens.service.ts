import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';

import {
  CreateVerificationTokenDto,
  FindVerificationTokenDto,
  UpdateVerificationTokenDto,
} from '@/auth/verification-tokens/dto';
import { VerificationTokenEntity } from '@/auth/verification-tokens/entity';
import { VerificationTokenRepository } from '@/auth/verification-tokens/repository';
import {
  TokenLimits,
  VerificationTokenCreate,
} from '@/auth/verification-tokens/types';
import { VerificationTokenPurposeEnum } from '@/shared/types';

@Injectable()
export class VerificationTokensService {
  constructor(
    private readonly verificationTokenRepository: VerificationTokenRepository,
  ) {}

  async findAll(dto: FindVerificationTokenDto) {
    const [verificationTokens, total] =
      await this.verificationTokenRepository.findAll(dto);

    return {
      data: verificationTokens,
      total,
    };
  }

  async findLatest(contactId: string, purpose: VerificationTokenPurposeEnum) {
    return await this.verificationTokenRepository.findLatest({
      contactId,
      purpose,
    });
  }

  // Returns the failed attempt count after this one.
  async incrementFailedAttempts(verificationToken: VerificationTokenEntity) {
    return await this.verificationTokenRepository.incrementFailedAttempts(
      verificationToken,
    );
  }

  async deleteAllForContact(
    contactId: string,
    purpose: VerificationTokenPurposeEnum,
  ) {
    return await this.verificationTokenRepository.deleteAllForContact(
      contactId,
      purpose,
    );
  }

  // Single-use tokens (e.g. email verification links). False when the token
  // was already used, replaced or never existed.
  async consume(
    tokenHash: string,
    purpose: VerificationTokenPurposeEnum,
    manager?: EntityManager,
  ) {
    return await this.verificationTokenRepository.consume(
      tokenHash,
      purpose,
      manager,
    );
  }

  // For a token that never reached the contact: as if it wasn't created.
  async discard(tokenHash: string, purpose: VerificationTokenPurposeEnum) {
    await this.verificationTokenRepository.discard(tokenHash, purpose);
  }

  async findById(verificationTokenId: string) {
    const verificationToken =
      await this.verificationTokenRepository.findById(verificationTokenId);

    if (verificationToken === null) {
      throw new NotFoundException('Verification token not found');
    }

    return verificationToken;
  }

  async create(dto: CreateVerificationTokenDto) {
    await this.checkExistingVerificationToken(dto.tokenHash);

    const usedAt = dto.used ? new Date() : null;

    return this.verificationTokenRepository.create({
      ...dto,
      usedAt,
    });
  }

  // Null when created, otherwise the limit that refused it.
  replaceWithinLimits(dto: VerificationTokenCreate, limits: TokenLimits) {
    return this.verificationTokenRepository.replaceWithinLimits(dto, limits);
  }

  async update(verificationTokenId: string, dto: UpdateVerificationTokenDto) {
    const verificationToken = await this.findById(verificationTokenId);
    let usedAt = verificationToken.usedAt;

    if (
      dto.tokenHash !== undefined &&
      verificationToken.tokenHash !== dto.tokenHash
    ) {
      await this.checkExistingVerificationToken(
        dto.tokenHash,
        verificationTokenId,
      );
    }

    if (dto.used !== undefined) {
      if (dto.used === false) {
        usedAt = null;
      } else if (verificationToken.usedAt === null) {
        usedAt = new Date();
      }
    }

    return await this.verificationTokenRepository.update(verificationToken, {
      ...dto,
      usedAt,
    });
  }

  async delete(verificationTokenId: string) {
    const verificationToken = await this.findById(verificationTokenId);
    return await this.verificationTokenRepository.delete(verificationToken);
  }

  async restore(verificationTokenId: string) {
    const verificationToken = await this.verificationTokenRepository.findById(
      verificationTokenId,
      true,
    );

    if (verificationToken === null) {
      throw new NotFoundException('Verification token not found');
    }

    return await this.verificationTokenRepository.restore(verificationToken);
  }

  // Helpers

  async checkExistingVerificationToken(tokenHash: string, IgnoreId?: string) {
    const existingVerificationToken =
      await this.verificationTokenRepository.exists(tokenHash, IgnoreId);

    if (existingVerificationToken) {
      throw new ConflictException(
        'Verification token already present with the same token hash',
      );
    }
  }
}
