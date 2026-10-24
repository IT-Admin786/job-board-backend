import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { VerificationTokenRepository } from '@/auth/verification-tokens/repository';
import { VerificationTokensService } from './verification-tokens.service';

describe('VerificationTokensService', () => {
  let service: VerificationTokensService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VerificationTokensService,
        {
          provide: VerificationTokenRepository,
          useValue: createMock<VerificationTokenRepository>(),
        },
      ],
    }).compile();

    service = module.get<VerificationTokensService>(VerificationTokensService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
