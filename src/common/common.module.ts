import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { StateEntity } from '@/common/entity/states.entity';
import { CityEntity } from '@/common/entity/cities.entity';
import { LanguageEntity } from '@/common/entity/languages.entity';
import { SystemConfigEntity } from '@/common/entity/system-configs.entity';
import { CertificationAreaEntity } from '@/common/entity/certification-areas.entity';
import { CertificationAreaTypeEntity } from '@/common/entity/certification-area-types.entity';

import { CountriesModule } from './countries/countries.module';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [
        StateEntity,
        CityEntity,
        LanguageEntity,
        SystemConfigEntity,
        CertificationAreaEntity,
        CertificationAreaTypeEntity,
      ],
      'postgres',
    ),
    CountriesModule,
  ],
})
export class CommonModule {}
