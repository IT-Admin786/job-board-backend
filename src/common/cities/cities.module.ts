import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CitiesService } from '@/common/cities/service';
import { CitiesController } from '@/common/cities/controller';
import { CityRepository } from '@/common/cities/repository';
import { CityEntity } from '@/common/cities/entities';

@Module({
  imports: [TypeOrmModule.forFeature([CityEntity], 'postgres')],
  controllers: [CitiesController],
  providers: [CitiesService, CityRepository],
  exports: [CitiesService],
})
export class CitiesModule {}
