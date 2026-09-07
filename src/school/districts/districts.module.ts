import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { DistrictsController } from './controller';
import { DistrictEntity } from './entity';
import { DistrictRepository } from './repository';
import { DistrictsService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([DistrictEntity], 'postgres')],
  controllers: [DistrictsController],
  providers: [DistrictsService, DistrictRepository],
  exports: [DistrictsService],
})
export class DistrictsModule {}
