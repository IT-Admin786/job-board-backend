import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateOauthAccountDto,
  FindOauthAccountDto,
  UpdateOauthAccountDto,
} from '@/auth/oauth-accounts/dto';
import { OauthAccountRepository } from '@/auth/oauth-accounts/repository';

@Injectable()
export class OauthAccountsService {
  constructor(
    private readonly oauthAccountRepository: OauthAccountRepository,
  ) {}

  async findAll(dto: FindOauthAccountDto) {
    const [oauthAccounts, total] =
      await this.oauthAccountRepository.findAll(dto);

    return {
      data: oauthAccounts,
      total,
    };
  }

  async findById(oauthAccountId: string) {
    const oauthAccount =
      await this.oauthAccountRepository.findById(oauthAccountId);

    if (!oauthAccount) {
      throw new NotFoundException('Oauth account not found');
    }

    return oauthAccount;
  }

  async create(dto: CreateOauthAccountDto) {
    await this.checkExistingOauthAccount(dto.providerUserId);

    return this.oauthAccountRepository.create(dto);
  }

  async update(oauthAccountId: string, dto: UpdateOauthAccountDto) {
    const oauthAccount = await this.findById(oauthAccountId);

    if (
      dto.providerUserId &&
      oauthAccount.providerUserId !== dto.providerUserId
    ) {
      await this.checkExistingOauthAccount(dto.providerUserId, oauthAccountId);
    }

    return await this.oauthAccountRepository.update(oauthAccount, dto);
  }

  async delete(oauthAccountId: string) {
    const oauthAccount = await this.findById(oauthAccountId);
    return await this.oauthAccountRepository.delete(oauthAccount);
  }

  async restore(oauthAccountId: string) {
    const oauthAccount = await this.oauthAccountRepository.findById(
      oauthAccountId,
      true,
    );

    if (!oauthAccount) {
      throw new NotFoundException('Oauth account not found');
    }

    return await this.oauthAccountRepository.restore(oauthAccount);
  }

  // Helpers

  async checkExistingOauthAccount(providerUserId: string, IgnoreId?: string) {
    const existingOauthAccount = await this.oauthAccountRepository.exists(
      providerUserId,
      IgnoreId,
    );

    if (existingOauthAccount) {
      throw new ConflictException(
        'Oauth account already present with the same provider user id',
      );
    }
  }
}
