import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { OauthAccountEntity } from '@/auth/oauth-accounts/entity';
import { OauthAccountRepository } from './oauth-accounts.repository';

describe('OauthAccountRepository', () => {
  let repository: OauthAccountRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OauthAccountRepository,
        {
          provide: getRepositoryToken(OauthAccountEntity, 'postgres'),
          useValue: createMock<Repository<OauthAccountEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<OauthAccountRepository>(OauthAccountRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
