import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobProfilesModule } from '@/job/job-profiles/job-profiles.module';
import { ScreeningQuestionsModule } from '@/job/screening-questions/screening-questions.module';
import {
  JobProfileScreeningQuestionsAdminController,
  JobProfileScreeningQuestionsPublicController,
} from './controller';
import { JobProfileScreeningQuestionEntity } from './entity';
import { JobProfileScreeningQuestionsRepository } from './repository';
import { JobProfileScreeningQuestionsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobProfileScreeningQuestionEntity], 'postgres'),
    JobProfilesModule,
    ScreeningQuestionsModule,
  ],
  controllers: [
    JobProfileScreeningQuestionsAdminController,
    JobProfileScreeningQuestionsPublicController,
  ],
  providers: [
    JobProfileScreeningQuestionsService,
    JobProfileScreeningQuestionsRepository,
  ],
  exports: [JobProfileScreeningQuestionsService],
})
export class JobProfileScreeningQuestionsModule {}
