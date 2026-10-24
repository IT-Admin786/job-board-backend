import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  JobScreeningQuestionsAdminController,
  JobScreeningQuestionsPublicController,
} from './controller';
import { JobScreeningQuestionEntity } from './entity';
import { JobScreeningQuestionsService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([JobScreeningQuestionEntity], 'postgres')],
  controllers: [
    JobScreeningQuestionsAdminController,
    JobScreeningQuestionsPublicController,
  ],
  providers: [JobScreeningQuestionsService],
  exports: [JobScreeningQuestionsService],
})
export class JobScreeningQuestionsModule {}
