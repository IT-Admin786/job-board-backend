import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { BlogTagsService } from '@/blog/blog-tags/service';
import { BlogTagsAdminController } from './blog-tags-admin.controller';

describe('BlogTagsAdminController', () => {
  let controller: BlogTagsAdminController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BlogTagsAdminController],
      providers: [
        { provide: BlogTagsService, useValue: createMock<BlogTagsService>() },
      ],
    }).compile();

    controller = module.get<BlogTagsAdminController>(BlogTagsAdminController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
