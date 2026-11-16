import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  JobApplicationQuestionAnswersAdminController,
  JobApplicationQuestionAnswersPublicController,
} from './controller';
import { JobApplicationQuestionAnswerEntity } from './entity';
import { JobApplicationQuestionAnswersService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobApplicationQuestionAnswerEntity], 'postgres'),
  ],
  controllers: [
    JobApplicationQuestionAnswersAdminController,
    JobApplicationQuestionAnswersPublicController,
  ],
  providers: [JobApplicationQuestionAnswersService],
  exports: [JobApplicationQuestionAnswersService],
})
export class JobApplicationQuestionAnswersModule {}
