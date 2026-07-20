import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CountryEntity } from './entity/countries.entity';
import { StateEntity } from './entity/states.entity';
import { CityEntity } from './entity/cities.entity';

@Module({
  imports: [TypeOrmModule.forFeature([CountryEntity, StateEntity, CityEntity])],
})
export class CommonModule {}
