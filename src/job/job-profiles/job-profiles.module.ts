import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobProfilesController } from './controller';
import { JobProfileEntity } from './entity';
import { JobProfileRepository } from './repository';
import { JobProfilesService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([JobProfileEntity], 'postgres')],
  controllers: [JobProfilesController],
  providers: [JobProfilesService, JobProfileRepository],
  exports: [JobProfilesService],
})
export class JobProfilesModule {}
