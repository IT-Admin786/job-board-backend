import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { SystemConfigsService } from '@/common/system-configs/service';
import { SystemConfigsController } from './system-configs-admin.controller';

describe('SystemConfigsController', () => {
  let controller: SystemConfigsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SystemConfigsController],
      providers: [
        {
          provide: SystemConfigsService,
          useValue: createMock<SystemConfigsService>(),
        },
      ],
    }).compile();

    controller = module.get<SystemConfigsController>(SystemConfigsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
