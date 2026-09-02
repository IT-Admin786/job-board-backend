import { Module } from '@nestjs/common';

import { LanguagesModule } from '@/common/languages/languages.module';
import { MastersModule } from '@/common/masters/masters.module';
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
  ],
})
export class CommonModule {}
