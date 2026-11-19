import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobScreeningQuestionTypesModule } from '@/job/job-screening-question-types/job-screening-question-types.module';
import { JobsModule } from '@/job/jobs/jobs.module';
import {
  JobScreeningQuestionsAdminController,
  JobScreeningQuestionsApplicantController,
  JobScreeningQuestionsPublicController,
} from './controller';
import { JobScreeningQuestionEntity } from './entity';
import { JobScreeningQuestionRepository } from './repository';
import { JobScreeningQuestionsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobScreeningQuestionEntity], 'postgres'),
    JobsModule,
    JobScreeningQuestionTypesModule,
  ],
  controllers: [
    JobScreeningQuestionsAdminController,
    JobScreeningQuestionsApplicantController,
    JobScreeningQuestionsPublicController,
  ],
  providers: [JobScreeningQuestionsService, JobScreeningQuestionRepository],
  exports: [JobScreeningQuestionsService],
})
export class JobScreeningQuestionsModule {}
