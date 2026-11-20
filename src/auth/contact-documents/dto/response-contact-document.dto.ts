import { IsEnum } from 'class-validator';

import {
  BooleanField,
  DateField,
  NumberField,
  StringField,
  UuidField,
} from '@/shared/decorators';
import { ContactDocumentTypeEnum, MediaTypeEnum } from '@/shared/types';

// No fileUrl: documents are private (it holds a storage key). Download via
// GET /contact-documents/:contactDocumentId/download.
export class ContactDocumentResponseDto {
  @UuidField({})
  contactDocumentId: string;

  @StringField({
    example: ContactDocumentTypeEnum.RESUME,
    enum: ContactDocumentTypeEnum,
  })
  @IsEnum(ContactDocumentTypeEnum)
  type: ContactDocumentTypeEnum;

  @StringField({ example: 'resume.pdf' })
  fileName: string;

  @StringField({ example: MediaTypeEnum.DOCUMENT, enum: MediaTypeEnum })
  @IsEnum(MediaTypeEnum)
  mediaType: MediaTypeEnum;

  @StringField({ example: 'application/pdf' })
  mimeType: string;

  @NumberField({ example: 204800, description: 'size in bytes' })
  fileSize: number;

  @BooleanField({
    example: true,
    description: 'true for the resume used when applying to jobs',
  })
  isPrimary: boolean;

  @DateField({
    example: '2026-11-19T10:00:00.000Z',
    description: 'upload date',
  })
  createdAt: Date;
}
