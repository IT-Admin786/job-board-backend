import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobScreeningQuestionsModule } from '@/job/job-screening-questions/job-screening-questions.module';
import { JobsModule } from '@/job/jobs/jobs.module';
import {
  JobScreeningIdealAnswersAdminController,
  JobScreeningIdealAnswersPublicController,
} from './controller';
import { JobScreeningIdealAnswerEntity } from './entity';
import { JobScreeningIdealAnswerRepository } from './repository';
import { JobScreeningIdealAnswersService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobScreeningIdealAnswerEntity], 'postgres'),
    JobScreeningQuestionsModule,
    JobsModule,
  ],
  controllers: [
    JobScreeningIdealAnswersAdminController,
    JobScreeningIdealAnswersPublicController,
  ],
  providers: [
    JobScreeningIdealAnswersService,
    JobScreeningIdealAnswerRepository,
  ],
  exports: [JobScreeningIdealAnswersService],
})
export class JobScreeningIdealAnswersModule {}
