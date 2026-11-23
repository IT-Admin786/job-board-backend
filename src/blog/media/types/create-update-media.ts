import { CreateMediaDto } from '@/blog/media/dto';
import { MediaTypeEnum } from '@/shared/types';

export type MediaCreate = CreateMediaDto & {
  fileName: string;
  fileUrl: string;
  mediaType: MediaTypeEnum;
  mimeType: string;
  fileSize: number;
};

export type MediaUpdate = Partial<MediaCreate>;
