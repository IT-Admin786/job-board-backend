import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { QueryFailedError } from 'typeorm';

import { ContactDocumentEntity } from '@/auth/contact-documents/entity';
import { ContactDocumentRepository } from '@/auth/contact-documents/repository';
import { FileUploadService } from '@/shared/modules';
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
  const fileUrl =
    'http://localhost:3000/uploads/candidates/contact-1/resumes/key.pdf';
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
    isPrimary: false,
    fileUrl,
  };

  const primaryResumeConflict = new QueryFailedError('INSERT', [], {
    code: '23505',
    constraint: 'UQ_CONTACT_DOCUMENTS_PRIMARY_RESUME',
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

    fileUploadService.uploadWithMetadata.mockResolvedValue({
      fileName: 'resume.pdf',
      fileUrl,
      mediaType: MediaTypeEnum.DOCUMENT,
      mimeType: 'application/pdf',
      fileSize: 100,
    });
  });

  describe('uploadResume', () => {
    it('stores the file publicly and replaces the primary resume', async () => {
      repository.replacePrimaryResume.mockResolvedValue(resume);

      await service.uploadResume(contactId, file);

      expect(fileUploadService.uploadWithMetadata).toHaveBeenCalledWith(
        file,
        `candidates/${contactId}/${FileUploadFolderEnum.RESUMES}`,
      );
      expect(repository.replacePrimaryResume).toHaveBeenCalledWith(
        expect.objectContaining({
          contactId,
          type: ContactDocumentTypeEnum.RESUME,
          fileName: 'resume.pdf',
          fileUrl,
        }),
      );
    });

    it('removes the uploaded file when saving the row fails', async () => {
      repository.replacePrimaryResume.mockRejectedValue(new Error('db down'));

      await expect(service.uploadResume(contactId, file)).rejects.toThrow(
        'db down',
      );
      expect(fileUploadService.delete).toHaveBeenCalledWith(fileUrl);
    });

    it('returns 409 and removes the file when another upload won the primary resume', async () => {
      repository.replacePrimaryResume.mockRejectedValue(primaryResumeConflict);

      await expect(service.uploadResume(contactId, file)).rejects.toThrow(
        ConflictException,
      );
      expect(fileUploadService.delete).toHaveBeenCalledWith(fileUrl);
    });
  });

  describe('uploadMany', () => {
    it('saves one row per uploaded file', async () => {
      repository.createMany.mockResolvedValue([]);

      await service.uploadMany(contactId, ContactDocumentTypeEnum.OTHER, [
        file,
        file,
      ]);

      expect(fileUploadService.uploadWithMetadata).toHaveBeenCalledWith(
        file,
        `candidates/${contactId}/${FileUploadFolderEnum.DOCUMENTS}`,
      );
      expect(repository.createMany.mock.calls[0][0]).toHaveLength(2);
    });
  });

  describe('setPrimaryResume', () => {
    it('sets the resume as primary without exposing fileUrl or downloadUrl', async () => {
      repository.findById.mockResolvedValue(resume);
      repository.setPrimaryResume.mockResolvedValue({
        ...resume,
        isPrimary: true,
      });

      const result = await service.setPrimaryResume(
        contactId,
        contactDocumentId,
      );

      expect(repository.setPrimaryResume).toHaveBeenCalledWith(resume);
      expect(result.isPrimary).toBe(true);
      expect(result).not.toHaveProperty('fileUrl');
      expect(result).not.toHaveProperty('downloadUrl');
    });

    it('does not rewrite a resume that is already primary', async () => {
      repository.findById.mockResolvedValue({ ...resume, isPrimary: true });

      await service.setPrimaryResume(contactId, contactDocumentId);

      expect(repository.setPrimaryResume).not.toHaveBeenCalled();
    });

    it("throws NotFoundException for another candidate's resume", async () => {
      repository.findById.mockResolvedValue(null);

      await expect(
        service.setPrimaryResume(contactId, contactDocumentId),
      ).rejects.toThrow(NotFoundException);
      expect(repository.findById).toHaveBeenCalledWith(
        contactId,
        contactDocumentId,
      );
      expect(repository.setPrimaryResume).not.toHaveBeenCalled();
    });

    it('throws NotFoundException for a document that is not a resume', async () => {
      repository.findById.mockResolvedValue({
        ...resume,
        type: ContactDocumentTypeEnum.COVER_LETTER,
      });

      await expect(
        service.setPrimaryResume(contactId, contactDocumentId),
      ).rejects.toThrow(NotFoundException);
      expect(repository.setPrimaryResume).not.toHaveBeenCalled();
    });

    it('returns 409 when another request set a primary resume at the same time', async () => {
      repository.findById.mockResolvedValue(resume);
      repository.setPrimaryResume.mockRejectedValue(primaryResumeConflict);

      await expect(
        service.setPrimaryResume(contactId, contactDocumentId),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('getDownloadUrl', () => {
    it("returns the document's public URL", async () => {
      repository.findById.mockResolvedValue(resume);

      await expect(
        service.getDownloadUrl(contactId, contactDocumentId),
      ).resolves.toBe(fileUrl);
    });

    it("throws NotFoundException for another candidate's document", async () => {
      repository.findById.mockResolvedValue(null);

      await expect(
        service.getDownloadUrl(contactId, contactDocumentId),
      ).rejects.toThrow(NotFoundException);
      expect(repository.findById).toHaveBeenCalledWith(
        contactId,
        contactDocumentId,
        true,
      );
    });
  });

  describe('getPrimaryResumeAsUpload', () => {
    it('reads the primary resume from its public URL', async () => {
      repository.findPrimaryResume.mockResolvedValue({
        ...resume,
        fileName: 'resume.pdf',
        mimeType: 'application/pdf',
      });
      fileUploadService.readFile.mockResolvedValue(Buffer.from('pdf'));

      const upload = await service.getPrimaryResumeAsUpload(contactId);

      expect(fileUploadService.readFile).toHaveBeenCalledWith(fileUrl);
      expect(upload).toMatchObject({
        originalname: 'resume.pdf',
        mimetype: 'application/pdf',
        size: 3,
      });
    });
  });

  describe('delete', () => {
    it('soft deletes the document and keeps the stored file', async () => {
      repository.findById.mockResolvedValue(resume);

      await service.delete(contactId, contactDocumentId);

      expect(repository.softDelete).toHaveBeenCalledWith(contactDocumentId);
      expect(fileUploadService.delete).not.toHaveBeenCalled();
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
