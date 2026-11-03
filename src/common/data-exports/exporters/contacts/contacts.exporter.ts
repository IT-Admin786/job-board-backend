import { Injectable } from '@nestjs/common';

import { ExportContactDto } from '@/common/data-exports/dto';
import { ContactExportRepository } from '@/common/data-exports/repository';
import { DataExportResult } from '@/common/data-exports/types';
import { ExcelService } from '@/shared/modules';
import { ContactsExport } from './contacts.export';

@Injectable()
export class ContactsExporter {
  constructor(
    private readonly excelService: ExcelService,
    private readonly contactExportRepository: ContactExportRepository,
  ) {}

  fileName() {
    return `contacts-export-${new Date().toISOString().slice(0, 10)}.xlsx`;
  }

  async export(
    dto: ExportContactDto,
    fileName: string,
  ): Promise<DataExportResult> {
    const contactsExport = new ContactsExport(
      this.contactExportRepository,
      dto,
    );
    const file = await this.excelService.download(contactsExport, fileName);

    return { file, totalRows: contactsExport.contacts.rowCount };
  }
}
