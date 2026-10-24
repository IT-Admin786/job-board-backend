import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { TagsService } from '@/blog/tags/service';
import { TagsAdminController } from './tags-admin.controller';

describe('TagsAdminController', () => {
  let controller: TagsAdminController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TagsAdminController],
      providers: [
        { provide: TagsService, useValue: createMock<TagsService>() },
      ],
    }).compile();

    controller = module.get<TagsAdminController>(TagsAdminController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
