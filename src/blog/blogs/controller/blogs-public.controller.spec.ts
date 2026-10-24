import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { BlogsService } from '@/blog/blogs/service';
import { BlogsPublicController } from './blogs-public.controller';

describe('BlogsPublicController', () => {
  let controller: BlogsPublicController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BlogsPublicController],
      providers: [
        { provide: BlogsService, useValue: createMock<BlogsService>() },
      ],
    }).compile();

    controller = module.get<BlogsPublicController>(BlogsPublicController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
