import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

import {
  ContactDocumentResponseDto,
  FindContactDocumentDto,
} from '@/auth/contact-documents/dto';
import { ContactDocumentEntity } from '@/auth/contact-documents/entity';
import { ContactDocumentRepository } from '@/auth/contact-documents/repository';
import { ContactDocumentCreate } from '@/auth/contact-documents/types';
import { env } from '@/env';
import {
  FileUploadService,
  PrivateFileNotFoundError,
  PrivateFileTooLargeError,
} from '@/shared/modules';
import {
  ContactDocumentTypeEnum,
  FileUploadFolderEnum,
  PrivateFileAccess,
} from '@/shared/types';
import { candidateFolder } from '@/shared/utils';

// Partial unique index allowing one active resume per candidate (see the
// entity and migration).
const ACTIVE_RESUME_CONSTRAINT = 'UQ_CONTACT_DOCUMENTS_ACTIVE_RESUME';
const UNIQUE_VIOLATION_CODE = '23505';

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

    return { data: data.map((document) => this.toResponse(document)), total };
  }

  async findById(contactId: string, contactDocumentId: string) {
    const document = await this.contactDocumentRepository.findById(
      contactId,
      contactDocumentId,
    );

    if (!document) {
      throw new NotFoundException('Document not found');
    }

    return document;
  }

  // The new resume becomes the active one; the previous resume is kept
  // (inactive) rather than deleted.
  async uploadResume(contactId: string, file: Express.Multer.File) {
    const [input] = await this.uploadFiles(
      contactId,
      ContactDocumentTypeEnum.RESUME,
      [file],
    );

    // withCleanupOnFailure removes the uploaded file before the error is
    // translated, so a rejected upload never leaves a file behind.
    const document = await this.translateActiveResumeConflict(() =>
      this.withCleanupOnFailure([input], () =>
        this.contactDocumentRepository.replaceActiveResume(input),
      ),
    );

    return this.toResponse(document);
  }

  async uploadMany(
    contactId: string,
    type: Exclude<ContactDocumentTypeEnum, ContactDocumentTypeEnum.RESUME>,
    files: Express.Multer.File[],
  ) {
    const inputs = await this.uploadFiles(contactId, type, files);

    const documents = await this.withCleanupOnFailure(inputs, () =>
      this.contactDocumentRepository.createMany(inputs),
    );

    return documents.map((document) => this.toResponse(document));
  }

  async activateResume(contactId: string, contactDocumentId: string) {
    const document = await this.findById(contactId, contactDocumentId);

    if (document.type !== ContactDocumentTypeEnum.RESUME) {
      throw new NotFoundException('Resume not found');
    }

    if (document.isActive) {
      return this.toResponse(document);
    }

    return this.toResponse(
      await this.translateActiveResumeConflict(() =>
        this.contactDocumentRepository.activateResume(document),
      ),
    );
  }

  async download(
    contactId: string,
    contactDocumentId: string,
  ): Promise<{ document: ContactDocumentEntity; file: PrivateFileAccess }> {
    const document = await this.contactDocumentRepository.findById(
      contactId,
      contactDocumentId,
      true,
    );

    if (!document) {
      throw new NotFoundException('Document not found');
    }

    try {
      const file = await this.fileUploadService.getPrivateFile(
        document.fileUrl,
      );

      return { document, file };
    } catch (error) {
      if (error instanceof PrivateFileNotFoundError) {
        throw new NotFoundException('File not found');
      }

      throw error;
    }
  }

  // The candidate's active resume as an uploaded file, so the job
  // application flow stores its own independent copy (never a link to the
  // private file).
  async getActiveResumeAsUpload(
    contactId: string,
  ): Promise<Express.Multer.File> {
    const document =
      await this.contactDocumentRepository.findActiveResume(contactId);

    if (!document) {
      throw new BadRequestException('No active resume on your profile');
    }

    return this.toUpload(document);
  }

  // One of the candidate's own cover letters as an uploaded file - another
  // candidate's document, or any other type, is not found.
  async getCoverLetterAsUpload(
    contactId: string,
    contactDocumentId: string,
  ): Promise<Express.Multer.File> {
    const document = await this.contactDocumentRepository.findById(
      contactId,
      contactDocumentId,
      true,
    );

    if (!document || document.type !== ContactDocumentTypeEnum.COVER_LETTER) {
      throw new NotFoundException('Cover letter not found');
    }

    return this.toUpload(document);
  }

  // Soft delete only - the stored file is kept. Job applications hold their
  // own copies in job_attachments, so they are unaffected either way.
  async delete(contactId: string, contactDocumentId: string) {
    const document = await this.findById(contactId, contactDocumentId);

    await this.contactDocumentRepository.softDelete(document.contactDocumentId);
  }

  private async toUpload(
    document: ContactDocumentEntity,
  ): Promise<Express.Multer.File> {
    let buffer: Buffer;

    try {
      buffer = await this.fileUploadService.readPrivateFile(document.fileUrl);
    } catch (error) {
      if (error instanceof PrivateFileNotFoundError) {
        throw new NotFoundException('File not found');
      }

      if (error instanceof PrivateFileTooLargeError) {
        throw new BadRequestException(
          'This document is larger than the maximum allowed upload size',
        );
      }

      throw error;
    }

    return {
      originalname: document.fileName,
      mimetype: document.mimeType,
      size: buffer.length,
      buffer,
    } as Express.Multer.File;
  }

  // Two concurrent resume changes for one candidate can both try to set an
  // active resume; the unique index rejects the second - a conflict, not a
  // server error.
  private async translateActiveResumeConflict<T>(
    action: () => Promise<T>,
  ): Promise<T> {
    try {
      return await action();
    } catch (error) {
      if (this.isActiveResumeConflict(error)) {
        throw new ConflictException(
          'Your resume was changed by another request, please try again',
        );
      }

      throw error;
    }
  }

  private isActiveResumeConflict(error: unknown): boolean {
    if (!(error instanceof QueryFailedError)) {
      return false;
    }

    const driverError = error.driverError as {
      code?: string;
      constraint?: string;
    };

    return (
      driverError.code === UNIQUE_VIOLATION_CODE &&
      driverError.constraint === ACTIVE_RESUME_CONSTRAINT
    );
  }

  // Freshly saved entities carry every column, fileUrl included - only the
  // response fields may leave the API. downloadUrl is the authenticated
  // download route, never the private storage location.
  private toResponse(
    document: ContactDocumentEntity,
  ): ContactDocumentResponseDto {
    return {
      contactDocumentId: document.contactDocumentId,
      type: document.type,
      fileName: document.fileName,
      mediaType: document.mediaType,
      mimeType: document.mimeType,
      fileSize: document.fileSize,
      isActive: document.isActive,
      createdAt: document.createdAt,
      downloadUrl: `/api/${env.API_VERSION}/contact-documents/${document.contactDocumentId}/download`,
    };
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
        const metadata = await this.fileUploadService.uploadPrivateWithMetadata(
          file,
          folder,
        );

        inputs.push({ contactId, type, isActive: false, ...metadata });
      }
    } catch (error) {
      await this.removeFiles(inputs);
      throw error;
    }

    return inputs;
  }

  // Files are only kept once their rows are saved, so a failed insert
  // doesn't leave unreferenced private files behind.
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
        this.fileUploadService.deletePrivate(input.fileUrl).catch((error) => {
          this.logger.error(
            `Could not remove uploaded file ${input.fileUrl}`,
            error,
          );
        }),
      ),
    );
  }
}
