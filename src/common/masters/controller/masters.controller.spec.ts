import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { MastersController } from '@/common/masters/controller';
import { MastersService } from '@/common/masters/service';

describe('MastersController', () => {
  let controller: MastersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MastersController],
      providers: [
        { provide: MastersService, useValue: createMock<MastersService>() },
      ],
    }).compile();

    controller = module.get<MastersController>(MastersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
