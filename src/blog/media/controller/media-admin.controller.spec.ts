import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { MediaService } from '@/blog/media/service';
import { MediaAdminController } from './media-admin.controller';

describe('MediaAdminController', () => {
  let controller: MediaAdminController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MediaAdminController],
      providers: [
        { provide: MediaService, useValue: createMock<MediaService>() },
      ],
    }).compile();

    controller = module.get<MediaAdminController>(MediaAdminController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
