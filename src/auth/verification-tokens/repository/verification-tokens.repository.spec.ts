import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { VerificationTokenEntity } from '@/auth/verification-tokens/entity';
import { createTestingModule } from '@/shared/modules';
import { VerificationTokenRepository } from './verification-tokens.repository';

describe('VerificationTokenRepository', () => {
  let service: VerificationTokenRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [VerificationTokenEntity],
      providers: [VerificationTokenRepository],
    });

    service = module.get(VerificationTokenRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
