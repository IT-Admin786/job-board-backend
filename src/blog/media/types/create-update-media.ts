import { CreateMediaDto } from '@/blog/media/dto';
import { MediaTypeEnum } from '@/blog/types';

export type MediaCreate = CreateMediaDto & {
  fileName: string;
  fileUrl: string;
  mediaType: MediaTypeEnum;
  mimeType: string;
  fileSize: number;
};

export type MediaUpdate = Partial<CreateMediaDto>;
