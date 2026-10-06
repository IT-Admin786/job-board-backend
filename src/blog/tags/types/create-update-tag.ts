import { CreateTagDto } from '@/blog/tags/dto';
import { TagStatusEnum } from '@/blog/types';

export type TagCreate = CreateTagDto & {
  status: TagStatusEnum;
};

export type TagUpdate = Partial<CreateTagDto>;
