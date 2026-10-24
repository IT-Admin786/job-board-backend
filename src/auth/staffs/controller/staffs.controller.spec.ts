import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { StaffsService } from '@/auth/staffs/service';
import { StaffsController } from './staffs.controller';

describe('StaffsController', () => {
  let controller: StaffsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [StaffsController],
      providers: [
        { provide: StaffsService, useValue: createMock<StaffsService>() },
      ],
    }).compile();

    controller = module.get<StaffsController>(StaffsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
