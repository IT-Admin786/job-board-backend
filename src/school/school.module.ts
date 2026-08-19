import { Module } from '@nestjs/common';

import { DistrictAddressesModule } from './district-addresses/district-addresses.module';

@Module({
  imports: [DistrictAddressesModule],
})
export class SchoolModule {}
