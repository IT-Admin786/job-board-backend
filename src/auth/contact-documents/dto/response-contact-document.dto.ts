import { IsEnum } from 'class-validator';

import {
  BooleanField,
  DateField,
  NumberField,
  StringField,
  UuidField,
} from '@/shared/decorators';
import { ContactDocumentTypeEnum, MediaTypeEnum } from '@/shared/types';

// No fileUrl: documents are private (it holds a storage key); downloadUrl
// points at the authenticated download route instead.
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
  isActive: boolean;

  @DateField({
    example: '2026-11-19T10:00:00.000Z',
    description: 'upload date',
  })
  createdAt: Date;

  @StringField({
    example:
      '/api/v1/contact-documents/f759f5f3-8e13-4ca1-8555-7c3386db6590/download',
    description:
      'Authenticated download link - send the same login token/cookie to open it. Files are private and have no public URL.',
  })
  downloadUrl: string;
}
