import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { BlogsService } from '@/blog/blogs/service';
import { BlogsAdminController } from './blogs-admin.controller';

describe('BlogsAdminController', () => {
  let controller: BlogsAdminController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BlogsAdminController],
      providers: [
        { provide: BlogsService, useValue: createMock<BlogsService>() },
      ],
    }).compile();

    controller = module.get<BlogsAdminController>(BlogsAdminController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
