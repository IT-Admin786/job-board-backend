import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { MobileNumberRepository } from '@/auth/mobile-numbers/repository';
import { MobileNumbersService } from './mobile-numbers.service';

describe('MobileNumbersService', () => {
  let service: MobileNumbersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MobileNumbersService,
        {
          provide: MobileNumberRepository,
          useValue: createMock<MobileNumberRepository>(),
        },
      ],
    }).compile();

    service = module.get<MobileNumbersService>(MobileNumbersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
