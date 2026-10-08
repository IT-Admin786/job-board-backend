import { CreateTagDto } from '@/blog/tags/dto';
import { ActiveStatusEnum } from '@/shared/types';

export type TagCreate = CreateTagDto & {
  status: ActiveStatusEnum;
};

export type TagUpdate = Partial<CreateTagDto>;
