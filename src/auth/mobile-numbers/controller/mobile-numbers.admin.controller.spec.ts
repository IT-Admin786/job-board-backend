import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { MobileNumbersService } from '@/auth/mobile-numbers/service';
import { MobileNumbersController } from './mobile-numbers.admin.controller';

describe('MobileNumbersController', () => {
  let controller: MobileNumbersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MobileNumbersController],
      providers: [
        {
          provide: MobileNumbersService,
          useValue: createMock<MobileNumbersService>(),
        },
      ],
    }).compile();

    controller = module.get<MobileNumbersController>(MobileNumbersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
