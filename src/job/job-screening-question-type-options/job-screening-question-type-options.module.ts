import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobScreeningQuestionOptionsModule } from '@/job/job-screening-question-options/job-screening-question-options.module';
import { JobScreeningQuestionTypesModule } from '@/job/job-screening-question-types/job-screening-question-types.module';
import {
  JobScreeningQuestionTypeOptionsAdminController,
  JobScreeningQuestionTypeOptionsPublicController,
} from './controller';
import { JobScreeningQuestionTypeOptionEntity } from './entity';
import { JobScreeningQuestionTypeOptionRepository } from './repository';
import { JobScreeningQuestionTypeOptionsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [JobScreeningQuestionTypeOptionEntity],
      'postgres',
    ),
    JobScreeningQuestionTypesModule,
    JobScreeningQuestionOptionsModule,
  ],
  controllers: [
    JobScreeningQuestionTypeOptionsAdminController,
    JobScreeningQuestionTypeOptionsPublicController,
  ],
  providers: [
    JobScreeningQuestionTypeOptionsService,
    JobScreeningQuestionTypeOptionRepository,
  ],
  exports: [JobScreeningQuestionTypeOptionsService],
})
export class JobScreeningQuestionTypeOptionsModule {}
