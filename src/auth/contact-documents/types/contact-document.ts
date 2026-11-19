import { ContactDocumentTypeEnum, FileMetadata } from '@/shared/types';

export interface ContactDocumentCreate extends FileMetadata {
  contactId: string;
  type: ContactDocumentTypeEnum;
  isActive: boolean;
}
