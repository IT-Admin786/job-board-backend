export enum TagSortByEnum {
  NEWEST = 'newest',
  OLDEST = 'oldest',
  NAME_ASC = 'name_asc',
  NAME_DESC = 'name_desc',
}

export interface TagFindOne {
  name: string;
}
