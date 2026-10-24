import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { TagsService } from '@/blog/tags/service';
import { TagsPublicController } from './tags-public.controller';

describe('TagsPublicController', () => {
  let controller: TagsPublicController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TagsPublicController],
      providers: [
        { provide: TagsService, useValue: createMock<TagsService>() },
      ],
    }).compile();

    controller = module.get<TagsPublicController>(TagsPublicController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
