import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { BlogCommentsService } from '@/blog/blog-comments/service';
import { BlogCommentsAdminController } from './blog-comments-admin.controller';

describe('BlogCommentsAdminController', () => {
  let controller: BlogCommentsAdminController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BlogCommentsAdminController],
      providers: [
        {
          provide: BlogCommentsService,
          useValue: createMock<BlogCommentsService>(),
        },
      ],
    }).compile();

    controller = module.get<BlogCommentsAdminController>(
      BlogCommentsAdminController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
