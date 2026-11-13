import { Module } from '@nestjs/common';

import { DataExportsModule } from '@/common/data-exports/data-exports.module';
import { DataImportsModule } from '@/common/data-imports/data-imports.module';
import { EmailTemplateVariablesModule } from '@/common/email-template-variables/email-template-variables.module';
import { EmailTemplatesModule } from '@/common/email-templates/email-templates.module';
import { LanguagesModule } from '@/common/languages/languages.module';
import { MastersModule } from '@/common/masters/masters.module';
import { NotificationsModule } from '@/common/notifications/notifications.module';
import { SystemConfigsModule } from '@/common/system-configs/system-configs.module';
import { CertificationAreaTypesModule } from './certification-area-types/certification-area-types.module';
import { CertificationAreasModule } from './certification-areas/certification-areas.module';
import { SchoolTypesModule } from './school-types/school-types.module';

@Module({
  imports: [
    LanguagesModule,
    SystemConfigsModule,
    MastersModule,
    CertificationAreaTypesModule,
    CertificationAreasModule,
    SchoolTypesModule,
    EmailTemplatesModule,
    EmailTemplateVariablesModule,
    DataImportsModule,
    DataExportsModule,
    NotificationsModule,
  ],
})
export class CommonModule {}
