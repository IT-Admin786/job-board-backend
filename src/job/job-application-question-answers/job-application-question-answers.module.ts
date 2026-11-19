import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobApplicationsModule } from '@/job/job-application/job-applications.module';
import { JobScreeningQuestionsModule } from '@/job/job-screening-questions/job-screening-questions.module';
import { JobsModule } from '@/job/jobs/jobs.module';
import {
  JobApplicationQuestionAnswersAdminController,
  JobApplicationQuestionAnswersEmployerController,
  JobApplicationQuestionAnswersPublicController,
} from './controller';
import { JobApplicationQuestionAnswerEntity } from './entity';
import { JobApplicationQuestionAnswerRepository } from './repository';
import { JobApplicationQuestionAnswersService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobApplicationQuestionAnswerEntity], 'postgres'),
    JobApplicationsModule,
    JobScreeningQuestionsModule,
    JobsModule,
  ],
  controllers: [
    JobApplicationQuestionAnswersAdminController,
    JobApplicationQuestionAnswersEmployerController,
    JobApplicationQuestionAnswersPublicController,
  ],
  providers: [
    JobApplicationQuestionAnswersService,
    JobApplicationQuestionAnswerRepository,
  ],
  exports: [JobApplicationQuestionAnswersService],
})
export class JobApplicationQuestionAnswersModule {}
