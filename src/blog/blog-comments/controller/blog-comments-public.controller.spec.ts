import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { BlogCommentsService } from '@/blog/blog-comments/service';
import { BlogCommentsPublicController } from './blog-comments-public.controller';

describe('BlogCommentsPublicController', () => {
  let controller: BlogCommentsPublicController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BlogCommentsPublicController],
      providers: [
        {
          provide: BlogCommentsService,
          useValue: createMock<BlogCommentsService>(),
        },
      ],
    }).compile();

    controller = module.get<BlogCommentsPublicController>(
      BlogCommentsPublicController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
