import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { StaffEntity } from '@/auth/staffs/entity';
import { ContactsExporter } from '@/common/data-exports/exporters';
import { DataExportsService } from '@/common/data-exports/service';
import { ActiveStatusEnum, DataTransferTypeEnum } from '@/shared/types';
import { DataExportsAdminController } from './data-exports.admin.controller';

describe('DataExportsAdminController', () => {
  let controller: DataExportsAdminController;
  const dataExportsService = createMock<DataExportsService>();
  const contactsExporter = createMock<ContactsExporter>();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DataExportsAdminController],
      providers: [
        { provide: DataExportsService, useValue: dataExportsService },
        { provide: ContactsExporter, useValue: contactsExporter },
      ],
    }).compile();

    controller = module.get(DataExportsAdminController);
  });

  it('exports the contacts matching the filters', async () => {
    contactsExporter.fileName.mockReturnValue('contacts-export.xlsx');
    const dto = { search: 'priya', status: ActiveStatusEnum.ALL };

    await controller.exportContacts(
      createMock<StaffEntity>({ staffId: 'staff-1' }),
      dto,
    );

    expect(dataExportsService.download).toHaveBeenCalledWith(
      {
        type: DataTransferTypeEnum.CONTACTS,
        fileName: 'contacts-export.xlsx',
        filters: dto,
        staffId: 'staff-1',
      },
      expect.any(Function),
    );
  });
});
