import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobApplicationActivitiesModule } from '@/job/job-application-activities/job-application-activities.module';
import { JobApplicationsModule } from '@/job/job-application/job-applications.module';
import { JobApplicationNotesEmployerController } from './controller';
import { JobApplicationNoteEntity } from './entity';
import { JobApplicationNoteRepository } from './repository';
import { JobApplicationNotesService } from './service';

// Notes are internal to the employer's team, so there is no public
// controller.
@Module({
  imports: [
    TypeOrmModule.forFeature([JobApplicationNoteEntity], 'postgres'),
    JobApplicationsModule,
    JobApplicationActivitiesModule,
  ],
  controllers: [JobApplicationNotesEmployerController],
  providers: [JobApplicationNotesService, JobApplicationNoteRepository],
  exports: [JobApplicationNotesService],
})
export class JobApplicationNotesModule {}
