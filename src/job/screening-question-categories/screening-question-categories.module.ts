import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  ScreeningQuestionCategoriesAdminController,
  ScreeningQuestionCategoriesPublicController,
} from './controller';
import { ScreeningQuestionCategoryEntity } from './entity';
import { ScreeningQuestionCategoryRepository } from './repository';
import { ScreeningQuestionCategoriesService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ScreeningQuestionCategoryEntity], 'postgres'),
  ],
  controllers: [
    ScreeningQuestionCategoriesAdminController,
    ScreeningQuestionCategoriesPublicController,
  ],
  providers: [
    ScreeningQuestionCategoriesService,
    ScreeningQuestionCategoryRepository,
  ],
  exports: [ScreeningQuestionCategoriesService],
})
export class ScreeningQuestionCategoriesModule {}
