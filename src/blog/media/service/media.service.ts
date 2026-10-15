import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { CreateMediaDto, FindMediaDto, UpdateMediaDto } from '@/blog/media/dto';
import { MediaRepository } from '@/blog/media/repository';
import { MediaTypeEnum } from '@/blog/types';
import { FileUploadService } from '@/shared/modules';
import { FileUploadFolderEnum } from '@/shared/types';

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    private readonly mediaRepository: MediaRepository,
    private readonly fileUploadService: FileUploadService,
  ) {}

  async findAll(dto: FindMediaDto) {
    const [media, total] = await this.mediaRepository.findAll(dto);

    return { data: media, total };
  }

  async findDetailById(mediaId: string) {
    const media = await this.mediaRepository.findDetailById(mediaId);

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    return media;
  }

  async findById(mediaId: string) {
    const media = await this.mediaRepository.findById(mediaId);

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    return media;
  }

  // The media must all exist (and not be deleted) to be assigned to a blog.
  async findExistingByIds(mediaIds: string[]) {
    const media = await this.mediaRepository.findByIds(mediaIds);
    const foundIds = new Set(media.map(({ mediaId }) => mediaId));
    const missingIds = mediaIds.filter((mediaId) => !foundIds.has(mediaId));

    if (missingIds.length) {
      throw new BadRequestException(
        `Media not found: ${missingIds.join(', ')}`,
      );
    }

    return media;
  }

  // The file's mime type has already been checked against the allowed
  // image/video/document/text types by the controller.
  async upload(
    file: Express.Multer.File,
    dto: CreateMediaDto,
    folder: FileUploadFolderEnum = FileUploadFolderEnum.BLOG_MEDIA,
  ) {
    const { url, mimeType, size } = await this.fileUploadService.upload(
      file,
      folder,
    );

    const media = await this.mediaRepository.create({
      ...dto,
      fileName: file.originalname.slice(0, 255),
      fileUrl: url,
      mediaType: this.mediaTypeFromMimeType(mimeType),
      mimeType,
      fileSize: size,
    });

    return this.findDetailById(media.mediaId);
  }

  // The file is optional: without one only the metadata changes. With one,
  // the new file is uploaded to the same folder and replaces the old one.
  async update(
    mediaId: string,
    dto: UpdateMediaDto,
    file?: Express.Multer.File,
    folder: FileUploadFolderEnum = FileUploadFolderEnum.BLOG_MEDIA,
  ) {
    const media = await this.findById(mediaId);

    if (!file) {
      await this.mediaRepository.update(media, dto);

      return this.findDetailById(mediaId);
    }

    const oldFileUrl = media.fileUrl;
    const { url, mimeType, size } = await this.fileUploadService.upload(
      file,
      folder,
    );

    await this.mediaRepository.update(media, {
      ...dto,
      fileName: file.originalname.slice(0, 255),
      fileUrl: url,
      mediaType: this.mediaTypeFromMimeType(mimeType),
      mimeType,
      fileSize: size,
    });

    // The media already points at the new file, so failing to remove the old
    // one must not fail the request - it only leaves an orphaned file.
    await this.fileUploadService.delete(oldFileUrl).catch(() => {
      this.logger.warn(`Failed to delete replaced file of media ${mediaId}`);
    });

    return this.findDetailById(mediaId);
  }

  // Soft delete, and only for media no blog uses — deleting must never
  // change a blog's media behind its back. The stored file is kept so the
  // media can be restored.
  async delete(mediaId: string) {
    await this.findById(mediaId);

    if (await this.mediaRepository.isAssignedToAnyBlog(mediaId)) {
      throw new ConflictException(
        'Media is assigned to one or more blogs, remove it from them first',
      );
    }

    return this.mediaRepository.delete(mediaId);
  }

  async restore(mediaId: string) {
    const media = await this.mediaRepository.findById(mediaId, true);

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    return this.mediaRepository.restore(mediaId);
  }

  private mediaTypeFromMimeType(mimeType: string): MediaTypeEnum {
    if (mimeType.startsWith('image/')) {
      return MediaTypeEnum.IMAGE;
    }

    if (mimeType.startsWith('video/')) {
      return MediaTypeEnum.VIDEO;
    }

    if (mimeType.startsWith('text/')) {
      return MediaTypeEnum.TEXT;
    }

    return MediaTypeEnum.DOCUMENT;
  }
}
