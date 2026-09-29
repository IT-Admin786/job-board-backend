import { Transform } from 'class-transformer';
import { IsNotEmpty } from 'class-validator';

import { StringField, UuidField } from '@/shared/decorators';

// The commenting contact is never part of this body — it must come from the
// authenticated contact.
export class CreateBlogCommentDto {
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
