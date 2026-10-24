import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { BlogMediaRepository } from '@/blog/blog-media/repository';
import { MediaService } from '@/blog/media/service';
import { FileUploadService } from '@/shared/modules';
import { BlogMediaService } from './blog-media.service';

describe('BlogMediaService', () => {
  let service: BlogMediaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BlogMediaService,
        {
          provide: BlogMediaRepository,
          useValue: createMock<BlogMediaRepository>(),
        },
        { provide: MediaService, useValue: createMock<MediaService>() },
        {
          provide: FileUploadService,
          useValue: createMock<FileUploadService>(),
        },
      ],
    }).compile();

    service = module.get<BlogMediaService>(BlogMediaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
