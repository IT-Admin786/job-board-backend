import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobCategoriesModule } from '@/job/job-categories/job-categories.module';
import {
  JobProfilesController,
  JobProfilesPublicController,
} from './controller';
import { JobProfileEntity } from './entity';
import { JobProfileRepository } from './repository';
import { JobProfilesService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobProfileEntity], 'postgres'),
    JobCategoriesModule,
  ],
  controllers: [JobProfilesController, JobProfilesPublicController],
  providers: [JobProfilesService, JobProfileRepository],
  exports: [JobProfilesService],
})
export class JobProfilesModule {}
