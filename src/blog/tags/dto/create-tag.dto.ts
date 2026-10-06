import { Transform } from 'class-transformer';
import { Length } from 'class-validator';

import { StringField } from '@/shared/decorators';

// status is always set by the backend: a new tag starts active.
export class CreateTagDto {
  @StringField({
    description: 'tag name, unique across all non-deleted tags',
    example: 'Technology',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @Length(1, 100)
  name: string;
}
