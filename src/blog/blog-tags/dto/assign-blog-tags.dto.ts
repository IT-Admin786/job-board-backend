import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsUUID,
} from 'class-validator';

import { StringArrayField } from '@/shared/decorators';

export class AssignBlogTagsDto {
  @StringArrayField({
    description: 'ids of active tags to assign to the blog',
    example: ['3f1c2a8e-5b7d-4e2f-9a6c-1d8e4b7a2c90'],
  })
  @IsUUID(undefined, { each: true })
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ArrayUnique()
  tagIds: string[];
}
