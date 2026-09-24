import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';

import { FindVerificationTokenDto } from '@/auth/verification-tokens/dto';
import { VerificationTokenEntity } from '@/auth/verification-tokens/entity';
import {
  VerificationTokenCreate,
  VerificationTokenUpdate,
} from '@/auth/verification-tokens/types';
import { applyBooleanQueryFilter, paginate } from '@/shared/utils';

@Injectable()
export class VerificationTokenRepository {
  constructor(
    @InjectRepository(VerificationTokenEntity, 'postgres')
    private readonly repository: Repository<VerificationTokenEntity>,
  ) {}

  async findAll(dto: FindVerificationTokenDto) {
    const queryBuilder =
      this.repository.createQueryBuilder('verificationTokens');

    if (dto.contactId) {
      queryBuilder.andWhere('verificationTokens.contactId = :contactId', {
        contactId: dto.contactId,
      });
    }

    if (dto.purpose) {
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

  async exists(tokenHash: string, ignoreId?: string) {
    return this.repository.exists({
      where: {
        tokenHash,
        ...(ignoreId && {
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

  async create(dto: VerificationTokenCreate) {
    const newVerificationToken = this.repository.create(dto);
    return await this.repository.save(newVerificationToken);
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
