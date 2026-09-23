import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { OauthAccountEntity } from '@/auth/oauth-accounts/entity';
import { OauthAccountRepository } from '@/auth/oauth-accounts/repository';
import { createTestingModule } from '@/shared/modules';
import { OauthAccountsService } from './oauth-accounts.service';

describe('OauthAccountsService', () => {
  let service: OauthAccountsService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [OauthAccountEntity],
      providers: [OauthAccountsService, OauthAccountRepository],
    });

    service = module.get(OauthAccountsService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
