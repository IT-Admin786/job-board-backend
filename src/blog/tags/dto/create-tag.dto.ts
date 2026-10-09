import { NameField } from '@/shared/decorators';

// status is always set by the backend: a new tag starts active.
export class CreateTagDto {
  @NameField({
    description: 'tag name, unique across all non-deleted tags',
    example: 'Technology',
    minLength: 1,
    maxLength: 100,
  })
  name: string;
}
