import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobScreeningQuestionTypesModule } from '@/job/job-screening-question-types/job-screening-question-types.module';
import { JobScreeningQuestionsModule } from '@/job/job-screening-questions/job-screening-questions.module';
import { JobsModule } from '@/job/jobs/jobs.module';
import {
  JobScreeningQuestionTemplatesAdminController,
  JobScreeningQuestionTemplatesPublicController,
} from './controller';
import { JobScreeningQuestionTemplateEntity } from './entity';
import { JobScreeningQuestionTemplateRepository } from './repository';
import { JobScreeningQuestionTemplatesService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobScreeningQuestionTemplateEntity], 'postgres'),
    JobScreeningQuestionTypesModule,
    JobScreeningQuestionsModule,
    JobsModule,
  ],
  controllers: [
    JobScreeningQuestionTemplatesAdminController,
    JobScreeningQuestionTemplatesPublicController,
  ],
  providers: [
    JobScreeningQuestionTemplatesService,
    JobScreeningQuestionTemplateRepository,
  ],
  exports: [JobScreeningQuestionTemplatesService],
})
export class JobScreeningQuestionTemplatesModule {}
