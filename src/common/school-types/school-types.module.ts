import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SchoolTypesController } from './controller';
import { SchoolTypeEntity } from './entity';
import { SchoolTypeRepository } from './repository';
import { SchoolTypesService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([SchoolTypeEntity], 'postgres')],
  controllers: [SchoolTypesController],
  providers: [SchoolTypesService, SchoolTypeRepository],
  exports: [SchoolTypesService],
})
export class SchoolTypesModule {}
