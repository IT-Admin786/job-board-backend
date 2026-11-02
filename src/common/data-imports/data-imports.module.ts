import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactAddressesModule } from '@/auth/contact-addresses/contact-addresses.module';
import { ContactCertificationsModule } from '@/auth/contact-certifications/contact-certifications.module';
import { ContactEducationsModule } from '@/auth/contact-educations/contact-educations.module';
import { ContactEmploymentHistoriesModule } from '@/auth/contact-employment-histories/contact-employment-histories.module';
import { ContactLanguagesModule } from '@/auth/contact-languages/contact-languages.module';
import { ContactReferencesModule } from '@/auth/contact-references/contact-references.module';
import { ContactsModule } from '@/auth/contacts/contacts.module';
import { EmailsModule } from '@/auth/emails/emails.module';
import { MobileNumbersModule } from '@/auth/mobile-numbers/mobile-numbers.module';
import { RolesModule } from '@/auth/roles/roles.module';
import { DataImportsAdminController } from '@/common/data-imports/controller';
import { DataImportEntity } from '@/common/data-imports/entity';
import { ContactsImporter } from '@/common/data-imports/importers';
import { DataImportRepository } from '@/common/data-imports/repository';
import { DataImportsService } from '@/common/data-imports/service';
import { LanguagesModule } from '@/common/languages/languages.module';
import { ExcelModule } from '@/shared/modules';

// Imports of every type: their history, and the importers that write each
// type's rows (see importers/).
@Module({
  imports: [
    TypeOrmModule.forFeature([DataImportEntity], 'postgres'),
    ExcelModule,
    // Contacts importer
    RolesModule,
    LanguagesModule,
    ContactsModule,
    EmailsModule,
    MobileNumbersModule,
    ContactEmploymentHistoriesModule,
    ContactEducationsModule,
    ContactCertificationsModule,
    ContactLanguagesModule,
    ContactAddressesModule,
    ContactReferencesModule,
  ],
  controllers: [DataImportsAdminController],
  providers: [DataImportsService, DataImportRepository, ContactsImporter],
})
export class DataImportsModule {}
