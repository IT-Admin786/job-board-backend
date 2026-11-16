import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobScreeningQuestionTemplateGroupsModule } from '@/job/job-screening-question-template-groups/job-screening-question-template-groups.module';
import { JobScreeningQuestionTemplatesModule } from '@/job/job-screening-question-templates/job-screening-question-templates.module';
import {
  JobScreeningQuestionTemplateGroupItemsAdminController,
  JobScreeningQuestionTemplateGroupItemsPublicController,
} from './controller';
import { JobScreeningQuestionTemplateGroupItemEntity } from './entity';
import { JobScreeningQuestionTemplateGroupItemRepository } from './repository';
import { JobScreeningQuestionTemplateGroupItemsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [JobScreeningQuestionTemplateGroupItemEntity],
      'postgres',
    ),
    JobScreeningQuestionTemplateGroupsModule,
    JobScreeningQuestionTemplatesModule,
  ],
  controllers: [
    JobScreeningQuestionTemplateGroupItemsAdminController,
    JobScreeningQuestionTemplateGroupItemsPublicController,
  ],
  providers: [
    JobScreeningQuestionTemplateGroupItemsService,
    JobScreeningQuestionTemplateGroupItemRepository,
  ],
  exports: [JobScreeningQuestionTemplateGroupItemsService],
})
export class JobScreeningQuestionTemplateGroupItemsModule {}
