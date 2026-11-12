import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobScreeningQuestionTemplatesModule } from '@/job/job-screening-question-templates/job-screening-question-templates.module';
import {
  JobScreeningQuestionOptionTemplatesAdminController,
  JobScreeningQuestionOptionTemplatesPublicController,
} from './controller';
import { JobScreeningQuestionOptionTemplateEntity } from './entity';
import { JobScreeningQuestionOptionTemplateRepository } from './repository';
import { JobScreeningQuestionOptionTemplatesService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [JobScreeningQuestionOptionTemplateEntity],
      'postgres',
    ),
    JobScreeningQuestionTemplatesModule,
  ],
  controllers: [
    JobScreeningQuestionOptionTemplatesAdminController,
    JobScreeningQuestionOptionTemplatesPublicController,
  ],
  providers: [
    JobScreeningQuestionOptionTemplatesService,
    JobScreeningQuestionOptionTemplateRepository,
  ],
  exports: [JobScreeningQuestionOptionTemplatesService],
})
export class JobScreeningQuestionOptionTemplatesModule {}
