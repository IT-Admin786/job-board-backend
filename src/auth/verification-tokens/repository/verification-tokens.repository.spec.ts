import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { VerificationTokenEntity } from '@/auth/verification-tokens/entity';
import { VerificationTokenRepository } from './verification-tokens.repository';

describe('VerificationTokenRepository', () => {
  let repository: VerificationTokenRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VerificationTokenRepository,
        {
          provide: getRepositoryToken(VerificationTokenEntity, 'postgres'),
          useValue: createMock<Repository<VerificationTokenEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<VerificationTokenRepository>(
      VerificationTokenRepository,
    );
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
