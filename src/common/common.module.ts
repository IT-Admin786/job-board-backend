import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SystemConfigEntity } from '@/common/entity/system-configs.entity';
import { CertificationAreaEntity } from '@/common/entity/certification-areas.entity';
import { CertificationAreaTypeEntity } from '@/common/entity/certification-area-types.entity';

import { CountriesModule } from './countries/countries.module';
import { StatesModule } from './states/states.module';
import { CitiesModule } from './cities/cities.module';
import { LanguagesModule } from './languages/languages.module';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [
        SystemConfigEntity,
        CertificationAreaEntity,
        CertificationAreaTypeEntity,
      ],
      'postgres',
    ),
    CountriesModule,
    StatesModule,
    CitiesModule,
    LanguagesModule,
  ],
})
export class CommonModule {}
