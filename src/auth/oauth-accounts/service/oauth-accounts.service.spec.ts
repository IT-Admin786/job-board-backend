import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { OauthAccountRepository } from '@/auth/oauth-accounts/repository';
import { OauthAccountsService } from './oauth-accounts.service';

describe('OauthAccountsService', () => {
  let service: OauthAccountsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OauthAccountsService,
        {
          provide: OauthAccountRepository,
          useValue: createMock<OauthAccountRepository>(),
        },
      ],
    }).compile();

    service = module.get<OauthAccountsService>(OauthAccountsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
