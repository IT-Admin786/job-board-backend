import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CityEntity } from '@/common/cities/entities';
import { LanguageEntity } from '@/common/entity/languages.entity';
import { SystemConfigEntity } from '@/common/entity/system-configs.entity';
import { CertificationAreaEntity } from '@/common/entity/certification-areas.entity';
import { CertificationAreaTypeEntity } from '@/common/entity/certification-area-types.entity';

import { CountriesModule } from './countries/countries.module';
import { StatesModule } from './states/states.module';
import { CitiesModule } from './cities/cities.module';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [
        CityEntity,
        LanguageEntity,
        SystemConfigEntity,
        CertificationAreaEntity,
        CertificationAreaTypeEntity,
      ],
      'postgres',
    ),
    CountriesModule,
    StatesModule,
    CitiesModule,
  ],
})
export class CommonModule {}
