import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SchoolsController } from './controller';
import { SchoolEntity } from './entity';
import { SchoolRepository } from './repository';
import { SchoolsService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([SchoolEntity], 'postgres')],
  controllers: [SchoolsController],
  providers: [SchoolsService, SchoolRepository],
  exports: [SchoolsService],
})
export class SchoolsModule {}
