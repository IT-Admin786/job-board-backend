import { Test, TestingModule } from '@nestjs/testing';

import { MastersService } from '@/common/masters/service';
import { MastersController } from './masters.controller';

describe('MastersController', () => {
  let controller: MastersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MastersController],
      providers: [MastersService],
    }).compile();

    controller = module.get<MastersController>(MastersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
