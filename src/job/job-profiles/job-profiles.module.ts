import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  JobProfilesController,
  JobProfilesPublicController,
} from './controller';
import { JobProfileEntity } from './entity';
import { JobProfileRepository } from './repository';
import { JobProfilesService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([JobProfileEntity], 'postgres')],
  controllers: [JobProfilesController, JobProfilesPublicController],
  providers: [JobProfilesService, JobProfileRepository],
  exports: [JobProfilesService],
})
export class JobProfilesModule {}
