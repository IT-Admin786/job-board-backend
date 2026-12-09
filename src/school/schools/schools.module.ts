import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AddressesModule } from '@/school/addresses/addresses.module';
import { DistrictsModule } from '@/school/districts/districts.module';
import {
  SchoolsController,
  SchoolsEmployerController,
  SchoolsPublicController,
} from './controller';
import { SchoolEntity } from './entity';
import { SchoolRepository } from './repository';
import { SchoolsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([SchoolEntity], 'postgres'),
    AddressesModule,
    DistrictsModule,
  ],
  controllers: [
    SchoolsController,
    SchoolsEmployerController,
    SchoolsPublicController,
  ],
  providers: [SchoolsService, SchoolRepository],
  exports: [SchoolsService],
})
export class SchoolsModule {}
