import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiConflictResponse,
  ApiExtraModels,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  getSchemaPath,
} from '@nestjs/swagger';

import { StaffEntity } from '@/auth/staffs/entity';
import {
  DataImportResponseDto,
  FindDataImportDto,
} from '@/common/data-imports/dto';
import { ContactsImporter } from '@/common/data-imports/importers';
import {
  CONTACT_IMPORT_LIMITS,
  CONTACT_IMPORT_SHEETS,
} from '@/common/data-imports/importers/contacts/constants';
import { DataImportsService } from '@/common/data-imports/service';
import { EXCEL_MIME_TYPES } from '@/shared/constants';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  UploadedFile,
  UploadFile,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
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
  ) {}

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
}
