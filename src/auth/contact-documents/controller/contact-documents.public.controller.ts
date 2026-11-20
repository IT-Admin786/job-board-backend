import {
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import {
  ApiFoundResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';

import {
  ContactDocumentResponseDto,
  FindContactDocumentDto,
} from '@/auth/contact-documents/dto';
import { ContactDocumentsService } from '@/auth/contact-documents/service';
import { ContactEntity } from '@/auth/contacts/entity';
import {
  DOCUMENT_AND_IMAGE_MIME_TYPES,
  DOCUMENT_MIME_TYPES,
} from '@/shared/constants';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UploadedFile,
  UploadedFiles,
  UploadFile,
  UploadFiles,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import {
  ContactAuth,
  CurrentContact,
} from '@/shared/modules/authentication/decorator';
import { ContactDocumentTypeEnum } from '@/shared/types';

// Resume, cover letters and other documents of the logged-in candidate.
// Every route only sees the candidate's own documents.
@Controller('contact-documents')
@ApiTags('Contact Documents Public')
@ContactAuth()
export class ContactDocumentsPublicController {
  constructor(
    private readonly contactDocumentsService: ContactDocumentsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Find my documents, grouped by type, newest first' })
  @ApiPaginationResponse(ContactDocumentResponseDto, 'Documents retrieved')
  async findAll(
    @CurrentContact() contact: ContactEntity,
    @Query() dto: FindContactDocumentDto,
  ): Promise<ApiPaginationResponseDto<ContactDocumentResponseDto>> {
    const { data, total } = await this.contactDocumentsService.findAll(
      contact.contactId,
      dto,
    );

    return { success: true, message: 'Documents retrieved', data, total };
  }

  @Post('resume')
  @ApiOperation({
    summary: 'Upload or replace my resume',
    description:
      'The uploaded resume becomes the primary one. The previous resume is kept as non-primary, not deleted. PDF or DOCX only.',
  })
  @ApiCreatedSuccessResponse(ContactDocumentResponseDto, 'Resume uploaded')
  @UploadFile('resume')
  async uploadResume(
    @CurrentContact() contact: ContactEntity,
    @UploadedFile({ mimeTypes: DOCUMENT_MIME_TYPES, fieldName: 'resume' })
    resume: Express.Multer.File,
  ): Promise<ApiResponseDto<ContactDocumentResponseDto>> {
    const data = await this.contactDocumentsService.uploadResume(
      contact.contactId,
      resume,
    );

    return { success: true, message: 'Resume uploaded', data };
  }

  @Post('cover-letters')
  @ApiOperation({
    summary: 'Upload one or more cover letters',
    description: 'PDF or DOCX only.',
  })
  @ApiPaginationResponse(ContactDocumentResponseDto, 'Cover letters uploaded')
  @UploadFiles('coverLetters')
  async uploadCoverLetters(
    @CurrentContact() contact: ContactEntity,
    @UploadedFiles({
      mimeTypes: DOCUMENT_MIME_TYPES,
      fieldName: 'coverLetters',
    })
    coverLetters: Express.Multer.File[],
  ): Promise<ApiPaginationResponseDto<ContactDocumentResponseDto>> {
    const data = await this.contactDocumentsService.uploadMany(
      contact.contactId,
      ContactDocumentTypeEnum.COVER_LETTER,
      coverLetters,
    );

    return {
      success: true,
      message: 'Cover letters uploaded',
      data,
      total: data.length,
    };
  }

  @Post('certificates')
  @ApiOperation({
    summary: 'Upload one or more certificates (e.g. AWS Certification)',
    description: 'PDF, DOCX, JPEG or PNG.',
  })
  @ApiPaginationResponse(ContactDocumentResponseDto, 'Certificates uploaded')
  @UploadFiles('certificates')
  async uploadCertificates(
    @CurrentContact() contact: ContactEntity,
    @UploadedFiles({
      mimeTypes: DOCUMENT_AND_IMAGE_MIME_TYPES,
      fieldName: 'certificates',
    })
    certificates: Express.Multer.File[],
  ): Promise<ApiPaginationResponseDto<ContactDocumentResponseDto>> {
    const data = await this.contactDocumentsService.uploadMany(
      contact.contactId,
      ContactDocumentTypeEnum.CERTIFICATE,
      certificates,
    );

    return {
      success: true,
      message: 'Certificates uploaded',
      data,
      total: data.length,
    };
  }

  @Post('documents')
  @ApiOperation({
    summary: 'Upload one or more additional documents',
    description: 'PDF, DOCX, JPEG or PNG.',
  })
  @ApiPaginationResponse(ContactDocumentResponseDto, 'Documents uploaded')
  @UploadFiles('documents')
  async uploadDocuments(
    @CurrentContact() contact: ContactEntity,
    @UploadedFiles({
      mimeTypes: DOCUMENT_AND_IMAGE_MIME_TYPES,
      fieldName: 'documents',
    })
    documents: Express.Multer.File[],
  ): Promise<ApiPaginationResponseDto<ContactDocumentResponseDto>> {
    const data = await this.contactDocumentsService.uploadMany(
      contact.contactId,
      ContactDocumentTypeEnum.OTHER,
      documents,
    );

    return {
      success: true,
      message: 'Documents uploaded',
      data,
      total: data.length,
    };
  }

  @Patch(':contactDocumentId/primary')
  @ApiOperation({ summary: 'Make one of my resumes the primary resume' })
  @ApiSuccessResponse(ContactDocumentResponseDto, 'Primary resume set')
  @ApiNotFoundResponse({ description: 'Resume not found' })
  async setPrimaryResume(
    @CurrentContact() contact: ContactEntity,
    @UuidParam('contactDocumentId') contactDocumentId: string,
  ): Promise<ApiResponseDto<ContactDocumentResponseDto>> {
    const data = await this.contactDocumentsService.setPrimaryResume(
      contact.contactId,
      contactDocumentId,
    );

    return { success: true, message: 'Primary resume set', data };
  }

  @Get(':contactDocumentId/download')
  @ApiOperation({
    summary: 'Download one of my documents',
    description:
      'Streams the file (local storage) or redirects to a short-lived signed URL (Cloudinary).',
  })
  @ApiOkResponse({ description: 'The file' })
  @ApiFoundResponse({ description: 'Redirect to a short-lived signed URL' })
  @ApiNotFoundResponse({ description: 'Document not found' })
  async download(
    @CurrentContact() contact: ContactEntity,
    @UuidParam('contactDocumentId') contactDocumentId: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile | void> {
    const { document, file } = await this.contactDocumentsService.download(
      contact.contactId,
      contactDocumentId,
    );

    // Private documents must never be cached by shared caches.
    response.setHeader('Cache-Control', 'private, no-store');

    if ('url' in file) {
      response.redirect(file.url);
      return;
    }

    return new StreamableFile(file.stream, {
      type: document.mimeType,
      length: document.fileSize,
      disposition: `attachment; filename*=UTF-8''${encodeURIComponent(document.fileName)}`,
    });
  }

  @Delete(':contactDocumentId')
  @ApiOperation({
    summary: 'Delete one of my documents',
    description:
      'Job applications already submitted keep their own copy of the file and are not affected.',
  })
  @ApiSuccessResponseNoData('Document deleted')
  @ApiNotFoundResponse({ description: 'Document not found' })
  async delete(
    @CurrentContact() contact: ContactEntity,
    @UuidParam('contactDocumentId') contactDocumentId: string,
  ): Promise<ApiResponseDto> {
    await this.contactDocumentsService.delete(
      contact.contactId,
      contactDocumentId,
    );

    return { success: true, message: 'Document deleted' };
  }
}
