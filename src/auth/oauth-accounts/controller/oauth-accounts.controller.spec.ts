import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { OauthAccountsService } from '@/auth/oauth-accounts/service';
import { OauthAccountsController } from './oauth-accounts.controller';

describe('OauthAccountsController', () => {
  let controller: OauthAccountsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OauthAccountsController],
      providers: [
        {
          provide: OauthAccountsService,
          useValue: createMock<OauthAccountsService>(),
        },
      ],
    }).compile();

    controller = module.get<OauthAccountsController>(OauthAccountsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
