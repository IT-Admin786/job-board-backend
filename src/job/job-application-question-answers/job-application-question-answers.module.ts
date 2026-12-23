import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobsModule } from '@/job/jobs/jobs.module';
import {
  JobApplicationQuestionAnswersAdminController,
  JobApplicationQuestionAnswersEmployerController,
} from './controller';
import { JobApplicationQuestionAnswerEntity } from './entity';
import { JobApplicationQuestionAnswerRepository } from './repository';
import { JobApplicationQuestionAnswersService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobApplicationQuestionAnswerEntity], 'postgres'),
    JobsModule,
  ],
  controllers: [
    JobApplicationQuestionAnswersAdminController,
    JobApplicationQuestionAnswersEmployerController,
  ],
  providers: [
    JobApplicationQuestionAnswersService,
    JobApplicationQuestionAnswerRepository,
  ],
  exports: [JobApplicationQuestionAnswersService],
})
export class JobApplicationQuestionAnswersModule {}
