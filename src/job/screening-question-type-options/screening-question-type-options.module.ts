import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ScreeningQuestionsModule } from '@/job/screening-questions/screening-questions.module';
import {
  ScreeningQuestionTypeOptionsAdminController,
  ScreeningQuestionTypeOptionsPublicController,
} from './controller';
import { ScreeningQuestionTypeOptionEntity } from './entity';
import { ScreeningQuestionTypeOptionRepository } from './repository';
import { ScreeningQuestionTypeOptionsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ScreeningQuestionTypeOptionEntity], 'postgres'),
    ScreeningQuestionsModule,
  ],
  controllers: [
    ScreeningQuestionTypeOptionsAdminController,
    ScreeningQuestionTypeOptionsPublicController,
  ],
  providers: [
    ScreeningQuestionTypeOptionsService,
    ScreeningQuestionTypeOptionRepository,
  ],
  exports: [ScreeningQuestionTypeOptionsService],
})
export class ScreeningQuestionTypeOptionsModule {}
