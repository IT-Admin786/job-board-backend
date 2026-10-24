import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { VerificationTokensService } from '@/auth/verification-tokens/service';
import { VerificationTokensController } from './verification-tokens.controller';

describe('VerificationTokensController', () => {
  let controller: VerificationTokensController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [VerificationTokensController],
      providers: [
        {
          provide: VerificationTokensService,
          useValue: createMock<VerificationTokensService>(),
        },
      ],
    }).compile();

    controller = module.get<VerificationTokensController>(
      VerificationTokensController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
