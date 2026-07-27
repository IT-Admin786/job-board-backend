import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CountriesService } from '@/common/countries/service';
import { CountriesController } from '@/common/countries/controller';
import { CountryEntity } from '@/common/countries/entities';
import { CountryRepository } from '@/common/countries/repository';

@Module({
  imports: [TypeOrmModule.forFeature([CountryEntity], 'postgres')],
  controllers: [CountriesController],
  providers: [CountriesService, CountryRepository],
  exports: [CountriesService],
})
export class CountriesModule {}
