import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobProfileScreeningQuestionsModule } from '@/job/job-profile-screening-questions/job-profile-screening-questions.module';
import { JobsModule } from '@/job/jobs/jobs.module';
import { ScreeningQuestionsModule } from '@/job/screening-questions/screening-questions.module';
import {
  JobScreeningQuestionsAdminController,
  JobScreeningQuestionsEmployerController,
  JobScreeningQuestionsPublicController,
} from './controller';
import { JobScreeningQuestionEntity } from './entity';
import { JobScreeningQuestionRepository } from './repository';
import { JobScreeningQuestionsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobScreeningQuestionEntity], 'postgres'),
    JobsModule,
    JobProfileScreeningQuestionsModule,
    ScreeningQuestionsModule,
  ],
  controllers: [
    JobScreeningQuestionsAdminController,
    JobScreeningQuestionsEmployerController,
    JobScreeningQuestionsPublicController,
  ],
  providers: [JobScreeningQuestionsService, JobScreeningQuestionRepository],
  exports: [JobScreeningQuestionsService],
})
export class JobScreeningQuestionsModule {}
