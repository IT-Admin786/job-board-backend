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
import { OauthProviderEnum } from '@/shared/types';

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

  // For AuthService.googleLogin — returns null instead of throwing.
  findByProviderUserIdForAuth(
    provider: OauthProviderEnum,
    providerUserId: string,
  ) {
    return this.oauthAccountRepository.findByProviderUserId(
      provider,
      providerUserId,
    );
  }

  async create(dto: CreateOauthAccountDto) {
    await this.checkExistingOauthAccount(dto.provider, dto.providerUserId);

    return this.oauthAccountRepository.create(dto);
  }

  async update(oauthAccountId: string, dto: UpdateOauthAccountDto) {
    const oauthAccount = await this.findById(oauthAccountId);

    const provider = dto.provider ?? oauthAccount.provider;
    const providerUserId = dto.providerUserId ?? oauthAccount.providerUserId;

    if (
      provider !== oauthAccount.provider ||
      providerUserId !== oauthAccount.providerUserId
    ) {
      await this.checkExistingOauthAccount(
        provider,
        providerUserId,
        oauthAccountId,
      );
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

  async checkExistingOauthAccount(
    provider: OauthProviderEnum,
    providerUserId: string,
    IgnoreId?: string,
  ) {
    const existingOauthAccount = await this.oauthAccountRepository.exists(
      provider,
      providerUserId,
      IgnoreId,
    );

    if (existingOauthAccount) {
      throw new ConflictException(
        'Oauth account already present with the same provider and provider user id',
      );
    }
  }
}
