import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SchoolEntity } from '@/school/entity/schools.entity';
import { DistrictEntity } from '@/school/entity/districts.entity';
import { DistrictAddressEntity } from '@/school/entity/district-addresses.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [SchoolEntity, DistrictEntity, DistrictAddressEntity],
      'postgres',
    ),
  ],
})
export class SchoolModule {}
