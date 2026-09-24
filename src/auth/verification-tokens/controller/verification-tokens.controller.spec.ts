import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { VerificationTokenEntity } from '@/auth/verification-tokens/entity';
import { VerificationTokenRepository } from '@/auth/verification-tokens/repository';
import { VerificationTokensService } from '@/auth/verification-tokens/service';
import { createTestingModule } from '@/shared/modules';
import { VerificationTokensController } from './verification-tokens.controller';

describe('VerificationTokensController', () => {
  let controller: VerificationTokensController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [VerificationTokenEntity],
      providers: [VerificationTokenRepository, VerificationTokensService],
      controllers: [VerificationTokensController],
    });

    controller = module.get(VerificationTokensController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
