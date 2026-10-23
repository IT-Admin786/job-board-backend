import { TagEntity } from '@/blog/tags/entity';
import { ActiveStatusEnum } from '@/shared/types';

export enum TagSortByEnum {
  NEWEST = 'newest',
  OLDEST = 'oldest',
  NAME_ASC = 'name_asc',
  NAME_DESC = 'name_desc',
}

export interface TagFindOne {
  name: string;
}

export type TagWithStatus = TagEntity & {
  status: ActiveStatusEnum.ACTIVE | ActiveStatusEnum.INACTIVE;
};
