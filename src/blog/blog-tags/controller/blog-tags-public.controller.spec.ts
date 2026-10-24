import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { BlogTagsService } from '@/blog/blog-tags/service';
import { BlogTagsPublicController } from './blog-tags-public.controller';

describe('BlogTagsPublicController', () => {
  let controller: BlogTagsPublicController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BlogTagsPublicController],
      providers: [
        { provide: BlogTagsService, useValue: createMock<BlogTagsService>() },
      ],
    }).compile();

    controller = module.get<BlogTagsPublicController>(BlogTagsPublicController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
