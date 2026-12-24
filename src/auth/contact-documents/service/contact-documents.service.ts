import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

import { FindContactDocumentDto } from '@/auth/contact-documents/dto';
import { ContactDocumentRepository } from '@/auth/contact-documents/repository';
import { ContactDocumentCreate } from '@/auth/contact-documents/types';
import { UNIQUE_VIOLATION_CODE } from '@/shared/constants';
import { FileUploadService } from '@/shared/modules/file-upload';
import {
  ContactDocumentTypeEnum,
  FileMetadata,
  FileUploadFolderEnum,
} from '@/shared/types';
import { candidateFolder } from '@/shared/utils';

// Partial unique index allowing one primary resume per candidate (see the
// entity and migration).
const PRIMARY_RESUME_CONSTRAINT = 'UQ_CONTACT_DOCUMENTS_PRIMARY_RESUME';

const FOLDER_BY_TYPE: Record<ContactDocumentTypeEnum, FileUploadFolderEnum> = {
  [ContactDocumentTypeEnum.RESUME]: FileUploadFolderEnum.RESUMES,
  [ContactDocumentTypeEnum.COVER_LETTER]: FileUploadFolderEnum.COVER_LETTERS,
  [ContactDocumentTypeEnum.CERTIFICATE]: FileUploadFolderEnum.CERTIFICATES,
  [ContactDocumentTypeEnum.OTHER]: FileUploadFolderEnum.DOCUMENTS,
};

// Every method takes the logged-in candidate's contactId and only ever
// touches that candidate's documents.
@Injectable()
export class ContactDocumentsService {
  private readonly logger = new Logger(ContactDocumentsService.name);

  constructor(
    private readonly contactDocumentRepository: ContactDocumentRepository,
    private readonly fileUploadService: FileUploadService,
  ) {}

  async findAll(contactId: string, dto: FindContactDocumentDto) {
    const [data, total] = await this.contactDocumentRepository.findAll(
      contactId,
      dto,
    );

    return { data, total };
  }

  async findById(contactId: string, contactDocumentId: string) {
    const document = await this.contactDocumentRepository.findById(
      contactId,
      contactDocumentId,
    );

    if (document == null) {
      throw new NotFoundException('Document not found');
    }

    return document;
  }

  // The new resume becomes the primary one; the previous resume is kept
  // (non-primary) rather than deleted.
  async uploadResume(contactId: string, file: Express.Multer.File) {
    const [input] = await this.uploadFiles(
      contactId,
      ContactDocumentTypeEnum.RESUME,
      [file],
    );

    // withCleanupOnFailure removes the uploaded file before the error is
    // translated, so a rejected upload never leaves a file behind.
    const document = await this.translatePrimaryResumeConflict(() =>
      this.withCleanupOnFailure([input], () =>
        this.contactDocumentRepository.replacePrimaryResume(input),
      ),
    );

    return document;
  }

  async uploadMany(
    contactId: string,
    type: Exclude<ContactDocumentTypeEnum, ContactDocumentTypeEnum.RESUME>,
    files: Express.Multer.File[],
  ) {
    const inputs = await this.uploadFiles(contactId, type, files);

    return this.withCleanupOnFailure(inputs, () =>
      this.contactDocumentRepository.createMany(inputs),
    );
  }

  async setPrimaryResume(contactId: string, contactDocumentId: string) {
    const document = await this.findById(contactId, contactDocumentId);

    if (document.type !== ContactDocumentTypeEnum.RESUME) {
      throw new NotFoundException('Resume not found');
    }

    if (document.isPrimary) {
      return document;
    }

    return this.translatePrimaryResumeConflict(() =>
      this.contactDocumentRepository.setPrimaryResume(document),
    );
  }

  // The document's public URL, after the ownership check.
  async getDownloadUrl(
    contactId: string,
    contactDocumentId: string,
  ): Promise<string> {
    const document = await this.contactDocumentRepository.findById(
      contactId,
      contactDocumentId,
      true,
    );

    if (document == null) {
      throw new NotFoundException('Document not found');
    }

    return document.fileUrl;
  }

  // The candidate's primary resume, attached to job applications as is (same
  // stored file, a new job_attachments row).
  async getPrimaryResume(contactId: string): Promise<FileMetadata> {
    const document =
      await this.contactDocumentRepository.findPrimaryResume(contactId);

    if (document == null) {
      throw new BadRequestException('No primary resume on your profile');
    }

    return document;
  }

  // One of the candidate's own cover letters - another candidate's document,
  // or any other type, is not found.
  async getCoverLetter(
    contactId: string,
    contactDocumentId: string,
  ): Promise<FileMetadata> {
    const document = await this.contactDocumentRepository.findById(
      contactId,
      contactDocumentId,
      true,
    );

    if (
      document == null ||
      document.type !== ContactDocumentTypeEnum.COVER_LETTER
    ) {
      throw new NotFoundException('Cover letter not found');
    }

    return document;
  }

  // Soft delete only - the stored file is kept. Job applications reference the
  // same stored file through their own job_attachments rows.
  async delete(contactId: string, contactDocumentId: string) {
    const document = await this.findById(contactId, contactDocumentId);

    await this.contactDocumentRepository.softDelete(document.contactDocumentId);
  }

  // Two concurrent resume changes for one candidate can both try to set an
  // primary resume; the unique index rejects the second - a conflict, not a
  // server error.
  private async translatePrimaryResumeConflict<T>(
    action: () => Promise<T>,
  ): Promise<T> {
    try {
      return await action();
    } catch (error) {
      if (this.isPrimaryResumeConflict(error)) {
        throw new ConflictException(
          'Your resume was changed by another request, please try again',
        );
      }

      throw error;
    }
  }

  private isPrimaryResumeConflict(error: unknown): boolean {
    if (!(error instanceof QueryFailedError)) {
      return false;
    }

    const driverError = error.driverError as {
      code?: string;
      constraint?: string;
    };

    return (
      driverError.code === UNIQUE_VIOLATION_CODE &&
      driverError.constraint === PRIMARY_RESUME_CONSTRAINT
    );
  }

  private async uploadFiles(
    contactId: string,
    type: ContactDocumentTypeEnum,
    files: Express.Multer.File[],
  ): Promise<ContactDocumentCreate[]> {
    // Each candidate's files live in their own folder, one subfolder per type.
    const folder = candidateFolder(contactId, FOLDER_BY_TYPE[type]);
    const inputs: ContactDocumentCreate[] = [];

    try {
      for (const file of files) {
        const metadata = await this.fileUploadService.upload(file, folder);

        inputs.push({ contactId, type, isPrimary: false, ...metadata });
      }
    } catch (error) {
      await this.removeFiles(inputs);
      throw error;
    }

    return inputs;
  }

  // Files are only kept once their rows are saved, so a failed insert
  // doesn't leave unreferenced files behind.
  private async withCleanupOnFailure<T>(
    inputs: ContactDocumentCreate[],
    save: () => Promise<T>,
  ): Promise<T> {
    try {
      return await save();
    } catch (error) {
      await this.removeFiles(inputs);
      throw error;
    }
  }

  private async removeFiles(inputs: ContactDocumentCreate[]) {
    await Promise.all(
      inputs.map((input) =>
        this.fileUploadService.delete(input.fileUrl).catch((error) => {
          this.logger.error(
            `Could not remove uploaded file ${input.fileUrl}`,
            error,
          );
        }),
      ),
    );
  }
}
