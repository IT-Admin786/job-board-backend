import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactsModule } from '@/auth/contacts/contacts.module';
import { DataExportsAdminController } from '@/common/data-exports/controller';
import { DataExportEntity } from '@/common/data-exports/entity';
import { ContactsExporter } from '@/common/data-exports/exporters';
import {
  ContactExportRepository,
  DataExportRepository,
} from '@/common/data-exports/repository';
import { DataExportsService } from '@/common/data-exports/service';
import { ExcelModule } from '@/shared/modules';

// Exports of every type: each download is recorded, and the exporters
// build each type's file (see exporters/).
@Module({
  imports: [
    TypeOrmModule.forFeature([DataExportEntity], 'postgres'),
    ExcelModule,
    // Contacts exporter
    ContactsModule,
  ],
  controllers: [DataExportsAdminController],
  providers: [
    DataExportsService,
    DataExportRepository,
    ContactExportRepository,
    ContactsExporter,
  ],
})
export class DataExportsModule {}
