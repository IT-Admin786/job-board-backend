import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { OauthAccountEntity } from '@/auth/oauth-accounts/entity';
import { OauthAccountRepository } from '@/auth/oauth-accounts/repository';
import { OauthAccountsService } from '@/auth/oauth-accounts/service';
import { createTestingModule } from '@/shared/modules';
import { OauthAccountsController } from './oauth-accounts.controller';

describe('OauthAccountsController', () => {
  let controller: OauthAccountsController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [OauthAccountEntity],
      providers: [OauthAccountsService, OauthAccountRepository],
      controllers: [OauthAccountsController],
    });

    controller = module.get(OauthAccountsController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
