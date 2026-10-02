import { Transform } from 'class-transformer';
import { IsNotEmpty } from 'class-validator';

import {
  EmailField,
  MobileField,
  StringField,
  UuidField,
} from '@/shared/decorators';

// status and likeCount are always set by the backend: a new comment starts
// pending moderation with no likes.
export class CreateBlogCommentDto {
  @EmailField({
    description: 'email of the commenter',
    example: 'john.doe@example.com',
  })
  email: string;

  @MobileField({
    description: 'phone number of the commenter',
    example: '9876543210',
  })
  phone: string;

  @StringField({
    description: 'comment text',
    example: 'Very useful article',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsNotEmpty()
  comment: string;

  @UuidField({
    description:
      'id of the top-level comment on the same blog this comment replies to',
    example: '530cc94c-9714-4bdd-a8f0-20f840b94c66',
    optional: true,
  })
  parentCommentId?: string;
}
