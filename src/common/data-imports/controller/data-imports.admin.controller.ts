import {
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  StreamableFile,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiConflictResponse,
  ApiExtraModels,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
  ApiTooManyRequestsResponse,
  getSchemaPath,
} from '@nestjs/swagger';

import { StaffEntity } from '@/auth/staffs/entity';
import {
  DataImportResponseDto,
  FindDataImportDto,
} from '@/common/data-imports/dto';
import {
  ContactsImporter,
  ContactsTemplateExport,
} from '@/common/data-imports/importers';
import {
  CONTACT_IMPORT_LIMITS,
  CONTACT_IMPORT_SHEETS,
  CONTACT_IMPORT_TEMPLATE_FILE_NAME,
} from '@/common/data-imports/importers/contacts/constants';
import { DataImportsService } from '@/common/data-imports/service';
import { env } from '@/env';
import { EXCEL_MIME_TYPES, XLSX_MIME_TYPE } from '@/shared/constants';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  UploadedFile,
  UploadFile,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { ExcelService } from '@/shared/modules';
import {
  CurrentStaff,
  StaffAuth,
} from '@/shared/modules/authentication/decorator';
import { DataTransferTypeEnum } from '@/shared/types';

@Controller('admin/data-imports')
@ApiTags('Data Imports')
@ApiExtraModels(DataImportResponseDto)
@StaffAuth()
export class DataImportsAdminController {
  constructor(
    private readonly dataImportsService: DataImportsService,
    private readonly contactsImporter: ContactsImporter,
    private readonly excelService: ExcelService,
  ) {}

  @Get('contacts/template')
  @ApiOperation({
    summary:
      'Download the empty .xlsx workbook to fill in for a contacts import',
    description:
      'One sheet per table with its heading row, plus an Instructions sheet ' +
      'describing every column.',
  })
  @ApiProduces(XLSX_MIME_TYPE)
  @ApiOkResponse({
    description: 'The template workbook',
    schema: { type: 'string', format: 'binary' },
  })
  downloadContactsTemplate(): Promise<StreamableFile> {
    return this.excelService.download(
      new ContactsTemplateExport(),
      CONTACT_IMPORT_TEMPLATE_FILE_NAME,
    );
  }

  @Post('contacts')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Upload an .xlsx workbook of contacts to import',
    description:
      'The file (field name "file") is checked and queued, and the import runs in the background - ' +
      'poll GET /admin/data-imports/{dataImportId} until its status is "completed" or "failed". ' +
      `Sheets: ${Object.values(CONTACT_IMPORT_SHEETS).join(', ')}. ` +
      `At most ${CONTACT_IMPORT_LIMITS.maxContacts} contacts per file.`,
  })
  @ApiAcceptedResponse({
    description: 'Import queued',
    schema: {
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Contact import queued' },
        data: { $ref: getSchemaPath(DataImportResponseDto) },
      },
    },
  })
  @ApiConflictResponse({ description: 'This file was already uploaded' })
  @ApiTooManyRequestsResponse({ description: 'Too many imports are waiting' })
  @UploadFile('file', { maxSize: CONTACT_IMPORT_LIMITS.maxFileSize })
  async importContacts(
    @CurrentStaff() staff: StaffEntity,
    @Headers('origin') origin: string | undefined,
    @UploadedFile({
      mimeTypes: EXCEL_MIME_TYPES,
      maxSize: CONTACT_IMPORT_LIMITS.maxFileSize,
      fieldName: 'file',
    })
    file: Express.Multer.File,
  ): Promise<ApiResponseDto<DataImportResponseDto>> {
    const dataImport = await this.dataImportsService.upload(
      DataTransferTypeEnum.CONTACTS,
      file,
      staff.staffId,
      this.contactsImporter,
      { appUrl: this.appUrlOf(origin) },
    );

    return {
      success: true,
      message: 'Contact import queued',
      data: dataImport,
    };
  }

  @Get()
  @ApiOperation({ summary: 'Find data imports based on filters' })
  @ApiPaginationResponse(
    DataImportResponseDto,
    'Data imports fetched successfully',
  )
  async findAll(
    @Query() dto: FindDataImportDto,
  ): Promise<ApiPaginationResponseDto<DataImportResponseDto>> {
    const { data, total } = await this.dataImportsService.findAll(dto);

    return {
      success: true,
      message: 'Data imports fetched successfully',
      data,
      total,
    };
  }

  @Get(':dataImportId')
  @ApiOperation({
    summary: 'Find a data import, with its status and problem rows',
  })
  @ApiSuccessResponse(DataImportResponseDto, 'Data import found successfully')
  @ApiNotFoundResponse({ description: 'Data import not found' })
  async findById(
    @UuidParam('dataImportId') dataImportId: string,
  ): Promise<ApiResponseDto<DataImportResponseDto>> {
    const dataImport = await this.dataImportsService.findById(dataImportId);

    return {
      success: true,
      message: 'Data import found successfully',
      data: dataImport,
    };
  }

  // ====== Helper functions ======

  // The admin app the request came from, for links in the result files.
  // Only an allowed origin is trusted: the header can be set by any client.
  appUrlOf(origin: string | undefined) {
    return origin && env.ALLOWED_ORIGINS?.includes(origin) ? origin : null;
  }
}
