import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { QueryFailedError } from 'typeorm';

import { ContactDocumentEntity } from '@/auth/contact-documents/entity';
import { ContactDocumentRepository } from '@/auth/contact-documents/repository';
import { FileUploadService, PrivateFileNotFoundError } from '@/shared/modules';
import {
  ContactDocumentTypeEnum,
  FileUploadFolderEnum,
  MediaTypeEnum,
} from '@/shared/types';
import { ContactDocumentsService } from './contact-documents.service';

describe('ContactDocumentsService', () => {
  let service: ContactDocumentsService;
  let repository: DeepMocked<ContactDocumentRepository>;
  let fileUploadService: DeepMocked<FileUploadService>;

  const contactId = 'contact-1';
  const contactDocumentId = '0f6b4d6e-2f4a-4c1e-9b7d-3a2c1e0f9d8b';

  const file = {
    originalname: 'resume.pdf',
    mimetype: 'application/pdf',
    size: 100,
    buffer: Buffer.from('pdf'),
  } as Express.Multer.File;

  const resume: ContactDocumentEntity = {
    ...createMock<ContactDocumentEntity>(),
    contactDocumentId,
    contactId,
    type: ContactDocumentTypeEnum.RESUME,
    isActive: false,
    fileUrl: 'resumes/key.pdf',
  };

  const activeResumeConflict = new QueryFailedError('INSERT', [], {
    code: '23505',
    constraint: 'UQ_CONTACT_DOCUMENTS_ACTIVE_RESUME',
  } as unknown as Error);

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        ContactDocumentsService,
        {
          provide: ContactDocumentRepository,
          useValue: createMock<ContactDocumentRepository>(),
        },
        {
          provide: FileUploadService,
          useValue: createMock<FileUploadService>(),
        },
      ],
    }).compile();

    service = module.get(ContactDocumentsService);
    repository = module.get(ContactDocumentRepository);
    fileUploadService = module.get(FileUploadService);

    fileUploadService.uploadPrivateWithMetadata.mockResolvedValue({
      fileName: 'resume.pdf',
      fileUrl: 'resumes/key.pdf',
      mediaType: MediaTypeEnum.DOCUMENT,
      mimeType: 'application/pdf',
      fileSize: 100,
    });
  });

  describe('uploadResume', () => {
    it('stores the file privately and replaces the active resume', async () => {
      repository.replaceActiveResume.mockResolvedValue(resume);

      await service.uploadResume(contactId, file);

      expect(fileUploadService.uploadPrivateWithMetadata).toHaveBeenCalledWith(
        file,
        `candidates/${contactId}/${FileUploadFolderEnum.RESUMES}`,
      );
      expect(repository.replaceActiveResume).toHaveBeenCalledWith(
        expect.objectContaining({
          contactId,
          type: ContactDocumentTypeEnum.RESUME,
          fileName: 'resume.pdf',
          fileUrl: 'resumes/key.pdf',
        }),
      );
    });

    it('removes the uploaded file when saving the row fails', async () => {
      repository.replaceActiveResume.mockRejectedValue(new Error('db down'));

      await expect(service.uploadResume(contactId, file)).rejects.toThrow(
        'db down',
      );
      expect(fileUploadService.deletePrivate).toHaveBeenCalledWith(
        'resumes/key.pdf',
      );
    });

    it('returns 409 and removes the file when another upload won the active resume', async () => {
      repository.replaceActiveResume.mockRejectedValue(activeResumeConflict);

      await expect(service.uploadResume(contactId, file)).rejects.toThrow(
        ConflictException,
      );
      expect(fileUploadService.deletePrivate).toHaveBeenCalledWith(
        'resumes/key.pdf',
      );
    });
  });

  describe('uploadMany', () => {
    it('saves one row per uploaded file', async () => {
      repository.createMany.mockResolvedValue([]);

      await service.uploadMany(contactId, ContactDocumentTypeEnum.OTHER, [
        file,
        file,
      ]);

      expect(fileUploadService.uploadPrivateWithMetadata).toHaveBeenCalledWith(
        file,
        `candidates/${contactId}/${FileUploadFolderEnum.DOCUMENTS}`,
      );
      expect(repository.createMany.mock.calls[0][0]).toHaveLength(2);
    });
  });

  describe('activateResume', () => {
    it('throws NotFoundException for a document that is not a resume', async () => {
      repository.findById.mockResolvedValue({
        ...resume,
        type: ContactDocumentTypeEnum.COVER_LETTER,
      });

      await expect(
        service.activateResume(contactId, contactDocumentId),
      ).rejects.toThrow(NotFoundException);
      expect(repository.activateResume).not.toHaveBeenCalled();
    });

    it('returns 409 when another request activated a resume at the same time', async () => {
      repository.findById.mockResolvedValue(resume);
      repository.activateResume.mockRejectedValue(activeResumeConflict);

      await expect(
        service.activateResume(contactId, contactDocumentId),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('download', () => {
    it("throws NotFoundException for another candidate's document", async () => {
      repository.findById.mockResolvedValue(null);

      await expect(
        service.download(contactId, contactDocumentId),
      ).rejects.toThrow(NotFoundException);
      expect(repository.findById).toHaveBeenCalledWith(
        contactId,
        contactDocumentId,
        true,
      );
      expect(fileUploadService.getPrivateFile).not.toHaveBeenCalled();
    });

    it('returns 404 when the stored file is missing', async () => {
      repository.findById.mockResolvedValue(resume);
      fileUploadService.getPrivateFile.mockRejectedValue(
        new PrivateFileNotFoundError('resumes/key.pdf'),
      );

      await expect(
        service.download(contactId, contactDocumentId),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('delete', () => {
    it('soft deletes the document and keeps the stored file', async () => {
      repository.findById.mockResolvedValue(resume);

      await service.delete(contactId, contactDocumentId);

      expect(repository.softDelete).toHaveBeenCalledWith(contactDocumentId);
      expect(fileUploadService.deletePrivate).not.toHaveBeenCalled();
    });

    it("throws NotFoundException for another candidate's document", async () => {
      repository.findById.mockResolvedValue(null);

      await expect(
        service.delete(contactId, contactDocumentId),
      ).rejects.toThrow(NotFoundException);
      expect(repository.softDelete).not.toHaveBeenCalled();
    });
  });
});
