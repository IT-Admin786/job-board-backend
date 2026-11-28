import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobProfileScreeningQuestionsModule } from '@/job/job-profile-screening-questions/job-profile-screening-questions.module';
import {
  JobProfileScreeningQuestionIdealAnswersAdminController,
  JobProfileScreeningQuestionIdealAnswersEmployerController,
} from './controller';
import { JobProfileScreeningQuestionIdealAnswerEntity } from './entity';
import { JobProfileScreeningQuestionIdealAnswersRepository } from './repository';
import { JobProfileScreeningQuestionIdealAnswersService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [JobProfileScreeningQuestionIdealAnswerEntity],
      'postgres',
    ),
    JobProfileScreeningQuestionsModule,
  ],
  controllers: [
    JobProfileScreeningQuestionIdealAnswersAdminController,
    JobProfileScreeningQuestionIdealAnswersEmployerController,
  ],
  providers: [
    JobProfileScreeningQuestionIdealAnswersService,
    JobProfileScreeningQuestionIdealAnswersRepository,
  ],
  exports: [JobProfileScreeningQuestionIdealAnswersService],
})
export class JobProfileScreeningQuestionIdealAnswersModule {}
