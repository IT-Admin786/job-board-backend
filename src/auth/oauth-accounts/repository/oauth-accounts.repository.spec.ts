import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { OauthAccountEntity } from '@/auth/oauth-accounts/entity';
import { createTestingModule } from '@/shared/modules';
import { OauthAccountRepository } from './oauth-accounts.repository';

describe('OauthAccountRepository', () => {
  let service: OauthAccountRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [OauthAccountEntity],
      providers: [OauthAccountRepository],
    });

    service = module.get(OauthAccountRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
