import { CreateTagDto } from '@/blog/tags/dto';

export type TagCreate = CreateTagDto;

export type TagUpdate = Partial<CreateTagDto>;
