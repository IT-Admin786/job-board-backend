import { Length } from 'class-validator';

import { StringField } from '@/shared/decorators';

export class CreateJobApplicationNoteDto {
  @StringField({
    description: 'note content',
    example: 'Strong React portfolio. Recommend moving to technical interview.',
  })
  @Length(1, 5000)
  note: string;
}
