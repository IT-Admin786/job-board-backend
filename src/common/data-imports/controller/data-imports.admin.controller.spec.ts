import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import {
  ContactsImporter,
  ContactsTemplateExport,
} from '@/common/data-imports/importers';
import { DataImportsService } from '@/common/data-imports/service';
import { ExcelService } from '@/shared/modules';
import { DataImportsAdminController } from './data-imports.admin.controller';

describe('DataImportsAdminController', () => {
  let controller: DataImportsAdminController;
  const excelService = createMock<ExcelService>();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DataImportsAdminController],
      providers: [
        {
          provide: DataImportsService,
          useValue: createMock<DataImportsService>(),
        },
        {
          provide: ContactsImporter,
          useValue: createMock<ContactsImporter>(),
        },
        { provide: ExcelService, useValue: excelService },
      ],
    }).compile();

    controller = module.get<DataImportsAdminController>(
      DataImportsAdminController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('downloads the contacts template', async () => {
    await controller.downloadContactsTemplate();

    expect(excelService.download).toHaveBeenCalledWith(
      expect.any(ContactsTemplateExport),
      'contacts-import-template.xlsx',
    );
  });
});
