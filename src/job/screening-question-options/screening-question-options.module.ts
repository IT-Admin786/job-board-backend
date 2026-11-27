import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ScreeningQuestionsModule } from '@/job/screening-questions/screening-questions.module';
import {
  ScreeningQuestionOptionsAdminController,
  ScreeningQuestionOptionsPublicController,
} from './controller';
import { ScreeningQuestionOptionEntity } from './entity';
import { ScreeningQuestionOptionRepository } from './repository';
import { ScreeningQuestionOptionsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ScreeningQuestionOptionEntity], 'postgres'),
    ScreeningQuestionsModule,
  ],
  controllers: [
    ScreeningQuestionOptionsAdminController,
    ScreeningQuestionOptionsPublicController,
  ],
  providers: [
    ScreeningQuestionOptionsService,
    ScreeningQuestionOptionRepository,
  ],
  exports: [ScreeningQuestionOptionsService],
})
export class ScreeningQuestionOptionsModule {}
