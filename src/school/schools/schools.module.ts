import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SchoolsController, SchoolsEmployerController } from './controller';
import { SchoolEntity } from './entity';
import { SchoolRepository } from './repository';
import { SchoolsService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([SchoolEntity], 'postgres')],
  controllers: [SchoolsController, SchoolsEmployerController],
  providers: [SchoolsService, SchoolRepository],
  exports: [SchoolsService],
})
export class SchoolsModule {}
