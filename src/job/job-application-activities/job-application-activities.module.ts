import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobApplicationActivityEntity } from './entity';
import { JobApplicationActivityRepository } from './repository';
import { JobApplicationActivitiesService } from './service';

// No controller: activity history is read through
// JobApplicationsEmployerController, which owns the school scoping.
@Module({
  imports: [
    TypeOrmModule.forFeature([JobApplicationActivityEntity], 'postgres'),
  ],
  providers: [
    JobApplicationActivitiesService,
    JobApplicationActivityRepository,
  ],
  exports: [JobApplicationActivitiesService],
})
export class JobApplicationActivitiesModule {}
