import { Controller, Get, Query, StreamableFile } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';

import { StaffEntity } from '@/auth/staffs/entity';
import { ExportContactDto } from '@/common/data-exports/dto';
import { ContactsExporter } from '@/common/data-exports/exporters';
import { DataExportsService } from '@/common/data-exports/service';
import { EXCEL_WRITE_LIMITS, XLSX_MIME_TYPE } from '@/shared/constants';
import {
  CurrentStaff,
  StaffAuth,
} from '@/shared/modules/authentication/decorator';
import { DataTransferTypeEnum } from '@/shared/types';

@Controller('admin/data-exports')
@ApiTags('Data Exports')
@StaffAuth()
export class DataExportsAdminController {
  constructor(
    private readonly dataExportsService: DataExportsService,
    private readonly contactsExporter: ContactsExporter,
  ) {}

  @Get('contacts')
  @ApiOperation({
    summary: 'Download the contacts matching the filters as an .xlsx workbook',
    description:
      'Takes the contact list filters. The workbook has the same sheets and ' +
      'columns as the import template (contact_key is the contact id), so it ' +
      `can be edited and imported again. At most ${EXCEL_WRITE_LIMITS.maxRows} rows across all sheets.`,
  })
  @ApiProduces(XLSX_MIME_TYPE)
  @ApiOkResponse({
    description: 'The exported workbook',
    schema: { type: 'string', format: 'binary' },
  })
  @ApiUnprocessableEntityResponse({
    description: 'Too many rows; narrow the export with filters',
  })
  exportContacts(
    @CurrentStaff() staff: StaffEntity,
    @Query() dto: ExportContactDto,
  ): Promise<StreamableFile> {
    const fileName = this.contactsExporter.fileName();

    return this.dataExportsService.download(
      {
        type: DataTransferTypeEnum.CONTACTS,
        fileName,
        filters: dto,
        staffId: staff.staffId,
      },
      () => this.contactsExporter.export(dto, fileName),
    );
  }
}
