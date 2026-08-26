import { Module } from '@nestjs/common';

import { AddressesModule } from './addresses/addresses.module';
import { DistrictsModule } from './districts/districts.module';
import { SchoolsModule } from './schools/schools.module';

@Module({
  imports: [AddressesModule, DistrictsModule, SchoolsModule],
})
export class SchoolModule {}
