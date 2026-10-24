import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { SystemConfigsService } from '@/common/system-configs/service';
import { SystemConfigsPublicController } from './system-configs-public.controller';

describe('SystemConfigsPublicController', () => {
  let controller: SystemConfigsPublicController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SystemConfigsPublicController],
      providers: [
        {
          provide: SystemConfigsService,
          useValue: createMock<SystemConfigsService>(),
        },
      ],
    }).compile();

    controller = module.get<SystemConfigsPublicController>(
      SystemConfigsPublicController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
