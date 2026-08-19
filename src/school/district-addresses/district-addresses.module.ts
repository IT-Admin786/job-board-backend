import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { DistrictAddressesController } from './controller';
import { DistrictAddressEntity } from './entity';
import { DistrictAddressRepository } from './repository';
import { DistrictAddressesService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([DistrictAddressEntity], 'postgres')],
  controllers: [DistrictAddressesController],
  providers: [DistrictAddressesService, DistrictAddressRepository],
  exports: [DistrictAddressesService],
})
export class DistrictAddressesModule {}
