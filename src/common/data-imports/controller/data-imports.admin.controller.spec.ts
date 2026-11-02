import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactsImporter } from '@/common/data-imports/importers';
import { DataImportsService } from '@/common/data-imports/service';
import { DataImportsAdminController } from './data-imports.admin.controller';

describe('DataImportsAdminController', () => {
  let controller: DataImportsAdminController;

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
      ],
    }).compile();

    controller = module.get<DataImportsAdminController>(
      DataImportsAdminController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
