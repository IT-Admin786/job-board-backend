import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ScreeningQuestionCategoriesModule } from '@/job/screening-question-categories/screening-question-categories.module';
import {
  ScreeningQuestionsAdminController,
  ScreeningQuestionsPublicController,
} from './controller';
import { ScreeningQuestionsEntity } from './entity';
import { ScreeningQuestionRepository } from './repository';
import { ScreeningQuestionsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ScreeningQuestionsEntity], 'postgres'),
    ScreeningQuestionCategoriesModule,
  ],
  controllers: [
    ScreeningQuestionsAdminController,
    ScreeningQuestionsPublicController,
  ],
  providers: [ScreeningQuestionsService, ScreeningQuestionRepository],
  exports: [ScreeningQuestionsService],
})
export class ScreeningQuestionsModule {}
