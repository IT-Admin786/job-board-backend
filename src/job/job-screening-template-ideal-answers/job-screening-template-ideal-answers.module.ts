import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobScreeningQuestionTemplatesModule } from '@/job/job-screening-question-templates/job-screening-question-templates.module';
import {
  JobScreeningTemplateIdealAnswersAdminController,
  JobScreeningTemplateIdealAnswersPublicController,
} from './controller';
import { JobScreeningTemplateIdealAnswerEntity } from './entity';
import { JobScreeningTemplateIdealAnswerRepository } from './repository';
import { JobScreeningTemplateIdealAnswersService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [JobScreeningTemplateIdealAnswerEntity],
      'postgres',
    ),
    JobScreeningQuestionTemplatesModule,
  ],
  controllers: [
    JobScreeningTemplateIdealAnswersAdminController,
    JobScreeningTemplateIdealAnswersPublicController,
  ],
  providers: [
    JobScreeningTemplateIdealAnswersService,
    JobScreeningTemplateIdealAnswerRepository,
  ],
  exports: [JobScreeningTemplateIdealAnswersService],
})
export class JobScreeningTemplateIdealAnswersModule {}
