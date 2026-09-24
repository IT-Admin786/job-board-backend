import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { VerificationTokenEntity } from '@/auth/verification-tokens/entity';
import { VerificationTokenRepository } from '@/auth/verification-tokens/repository';
import { createTestingModule } from '@/shared/modules';
import { VerificationTokensService } from './verification-tokens.service';

describe('VerificationTokensService', () => {
  let service: VerificationTokensService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [VerificationTokenEntity],
      providers: [VerificationTokenRepository, VerificationTokensService],
    });

    service = module.get(VerificationTokensService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
