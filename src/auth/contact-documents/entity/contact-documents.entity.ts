import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity/contacts.entity';
import {
  BooleanColumn,
  EnumColumn,
  NameColumn,
  StringColumn,
  TextColumn,
  UuidColumn,
} from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { ContactDocumentTypeEnum, MediaTypeEnum } from '@/shared/types';

// Files a candidate keeps on their profile. Independent of job_attachments:
// applying to a job uploads its own copy there, so replacing or deleting a
// document here never touches a submitted application.
@Entity({ schema: 'auth', name: 'contact_documents' })
@Index('IDX_CONTACT_DOCUMENTS_CONTACT_ID_TYPE', ['contactId', 'type'])
@Index('IDX_CONTACT_DOCUMENTS_DELETED_AT', ['deletedAt'])
// At most one primary resume per candidate.
@Index('UQ_CONTACT_DOCUMENTS_PRIMARY_RESUME', ['contactId'], {
  unique: true,
  where: `"type" = 'RESUME' AND "is_primary" = true AND "deleted_at" IS NULL`,
})
export class ContactDocumentEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'contact_document_id' })
  contactDocumentId: string;

  @UuidColumn({ name: 'contact_id' })
  contactId: string;

  @EnumColumn({ name: 'type', enum: ContactDocumentTypeEnum })
  type: ContactDocumentTypeEnum;

  // File metadata columns mirror FileMetadata (see toFileMetadata).

  // Original filename - display/download name only, never a filesystem path.
  @NameColumn({ name: 'file_name', length: 255 })
  fileName: string;

  // From FileUploadService.uploadPrivateWithMetadata(): the private storage
  // key, not a public URL. Never exposed in API responses.
  @TextColumn({ name: 'file_url', select: false })
  fileUrl: string;

  @EnumColumn({ name: 'media_type', enum: MediaTypeEnum })
  mediaType: MediaTypeEnum;

  @StringColumn({ name: 'mime_type', length: 255 })
  mimeType: string;

  // Bytes.
  @Column({ name: 'file_size', type: 'integer' })
  fileSize: number;

  // Only meaningful for resumes: the one used when applying to jobs.
  @BooleanColumn({ name: 'is_primary', default: false })
  isPrimary: boolean;

  // Relations

  @ManyToOne(() => ContactEntity, (contact) => contact.documents, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'contact_id' })
  contact: ContactEntity;
}
