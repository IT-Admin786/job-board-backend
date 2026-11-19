import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobScreeningQuestionsModule } from '@/job/job-screening-questions/job-screening-questions.module';
import { JobsModule } from '@/job/jobs/jobs.module';
import {
  JobScreeningQuestionOptionsAdminController,
  JobScreeningQuestionOptionsPublicController,
} from './controller';
import { JobScreeningQuestionOptionEntity } from './entity';
import { JobScreeningQuestionOptionRepository } from './repository';
import { JobScreeningQuestionOptionsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobScreeningQuestionOptionEntity], 'postgres'),
    JobScreeningQuestionsModule,
    JobsModule,
  ],
  controllers: [
    JobScreeningQuestionOptionsAdminController,
    JobScreeningQuestionOptionsPublicController,
  ],
  providers: [
    JobScreeningQuestionOptionsService,
    JobScreeningQuestionOptionRepository,
  ],
  exports: [JobScreeningQuestionOptionsService],
})
export class JobScreeningQuestionOptionsModule {}
