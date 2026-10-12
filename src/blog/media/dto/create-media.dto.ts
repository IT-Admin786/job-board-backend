import { Length } from 'class-validator';

import { StringField } from '@/shared/decorators';

// The file itself is sent as multipart; everything else about it (name,
// url, type, size) is read from the upload, never from the body.
export class CreateMediaDto {
  @StringField({
    description: 'alternative text describing the media',
    example: 'Teacher reading with a student in a classroom',
    optional: true,
  })
  @Length(1, 255)
  altText?: string;
}
