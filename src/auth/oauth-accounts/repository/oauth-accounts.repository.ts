import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';

import {
  CreateOauthAccountDto,
  FindOauthAccountDto,
  UpdateOauthAccountDto,
} from '@/auth/oauth-accounts/dto';
import { OauthAccountEntity } from '@/auth/oauth-accounts/entity';
import { OauthProviderEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class OauthAccountRepository {
  constructor(
    @InjectRepository(OauthAccountEntity, 'postgres')
    private readonly repository: Repository<OauthAccountEntity>,
  ) {}

  async findAll(dto: FindOauthAccountDto) {
    const queryBuilder = this.repository.createQueryBuilder('oauth');

    if (dto.provider) {
      queryBuilder.andWhere('oauth.provider = :provider', {
        provider: dto.provider,
      });
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return await queryBuilder.getManyAndCount();
  }

  async findById(oauthAccountId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: { oauthAccountId },
      withDeleted,
    });
  }

  async findByProviderUserId(
    provider: OauthProviderEnum,
    providerUserId: string,
  ) {
    return this.repository.findOne({
      where: { provider, providerUserId },
    });
  }

  async exists(
    provider: OauthProviderEnum,
    providerUserId: string,
    ignoreId?: string,
  ) {
    return this.repository.exists({
      where: {
        provider,
        providerUserId,
        ...(ignoreId && {
          oauthAccountId: Not(ignoreId),
        }),
      },
    });
  }

  async create(dto: CreateOauthAccountDto) {
    const newOauthAccount = this.repository.create(dto);
    return await this.repository.save(newOauthAccount);
  }

  async update(oauth: OauthAccountEntity, dto: UpdateOauthAccountDto) {
    this.repository.merge(oauth, dto);
    return this.repository.save(oauth);
  }

  async delete(oauth: OauthAccountEntity) {
    oauth.deletedAt = new Date();
    return this.repository.save(oauth);
  }

  async restore(oauth: OauthAccountEntity) {
    oauth.deletedAt = null;
    return this.repository.save(oauth);
  }
}
