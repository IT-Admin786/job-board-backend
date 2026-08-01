import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CitiesModule } from '@/common/cities/cities.module';
import { CountriesModule } from '@/common/countries/countries.module';
import { CertificationAreaTypeEntity } from '@/common/entity/certification-area-types.entity';
import { CertificationAreaEntity } from '@/common/entity/certification-areas.entity';
import { LanguagesModule } from '@/common/languages/languages.module';
import { MastersModule } from '@/common/masters/masters.module';
import { StatesModule } from '@/common/states/states.module';
import { SystemConfigsModule } from '@/common/system-configs/system-configs.module';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [CertificationAreaEntity, CertificationAreaTypeEntity],
      'postgres',
    ),
    CountriesModule,
    StatesModule,
    CitiesModule,
    LanguagesModule,
    SystemConfigsModule,
    MastersModule,
  ],
})
export class CommonModule {}
