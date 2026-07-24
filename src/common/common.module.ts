import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CountryEntity } from '@/common/entity/countries.entity';
import { StateEntity } from '@/common/entity/states.entity';
import { CityEntity } from '@/common/entity/cities.entity';
import { LanguageEntity } from '@/common/entity/languages.entity';
import { SystemConfigEntity } from '@/common/entity/system-configs.entity';
import { CertificationAreaEntity } from '@/common/entity/certification-areas.entity';
import { CertificationAreaTypeEntity } from '@/common/entity/certification-area-types.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CountryEntity,
      StateEntity,
      CityEntity,
      LanguageEntity,
      SystemConfigEntity,
      CertificationAreaEntity,
      CertificationAreaTypeEntity,
    ]),
  ],
})
export class CommonModule {}
