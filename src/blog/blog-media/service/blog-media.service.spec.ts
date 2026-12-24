import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { Test } from '@nestjs/testing';

import { BlogMediaRepository } from '@/blog/blog-media/repository';
import { MediaService } from '@/blog/media/service';
import { FileUploadService } from '@/shared/modules/file-upload';
import { BlogMediaService } from './blog-media.service';

const BLOG_ID = 'blog-1';
const MEDIA_ID = '9b2f6c1e-4d3a-4f7b-8e2c-5a1d7c9e3b40';

describe('BlogMediaService content media', () => {
  let service: BlogMediaService;
  let repository: DeepMocked<BlogMediaRepository>;
  let mediaService: DeepMocked<MediaService>;

  beforeEach(async () => {
    repository = createMock<BlogMediaRepository>();
    mediaService = createMock<MediaService>();
    mediaService.findExistingByIds.mockResolvedValue([]);

    const module = await Test.createTestingModule({
      providers: [
        BlogMediaService,
        { provide: BlogMediaRepository, useValue: repository },
        { provide: MediaService, useValue: mediaService },
        {
          provide: FileUploadService,
          useValue: createMock<FileUploadService>(),
        },
      ],
    }).compile();

    service = module.get(BlogMediaService);
  });

  // UpdateBlogDto is a PartialType, so a JSON body can send
  // contentMediaIds: null past validation.
  it('leaves the content media as they are for null', async () => {
    const { sync } = await service.resolveChanges({ contentMediaIds: null });
    await service.sync(BLOG_ID, sync);

    expect(sync.contentMediaIds).toBeUndefined();
    expect(repository.deleteForBlog).not.toHaveBeenCalled();
    expect(repository.upsertMany).not.toHaveBeenCalled();
  });

  it('leaves the content media as they are when omitted', async () => {
    const { sync } = await service.resolveChanges({});
    await service.sync(BLOG_ID, sync);

    expect(repository.deleteForBlog).not.toHaveBeenCalled();
    expect(repository.upsertMany).not.toHaveBeenCalled();
  });

  it('clears the content media for an empty list', async () => {
    const { sync } = await service.resolveChanges({ contentMediaIds: [] });
    await service.sync(BLOG_ID, sync);

    expect(repository.deleteForBlog).toHaveBeenCalledWith(
      BLOG_ID,
      [],
      undefined,
    );
    expect(repository.upsertMany).not.toHaveBeenCalled();
  });

  it('replaces the content media with the given list', async () => {
    const { sync } = await service.resolveChanges({
      contentMediaIds: [MEDIA_ID],
    });
    await service.sync(BLOG_ID, sync);

    expect(repository.deleteForBlog).toHaveBeenCalledWith(
      BLOG_ID,
      [MEDIA_ID],
      undefined,
    );
    expect(repository.upsertMany).toHaveBeenCalledWith(
      [{ blogId: BLOG_ID, mediaId: MEDIA_ID }],
      undefined,
    );
  });
});
