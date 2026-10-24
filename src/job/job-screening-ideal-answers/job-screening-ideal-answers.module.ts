import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  JobScreeningIdealAnswersAdminController,
  JobScreeningIdealAnswersPublicController,
} from './controller';
import { JobScreeningIdealAnswerEntity } from './entity';
import { JobScreeningIdealAnswersService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobScreeningIdealAnswerEntity], 'postgres'),
  ],
  controllers: [
    JobScreeningIdealAnswersAdminController,
    JobScreeningIdealAnswersPublicController,
  ],
  providers: [JobScreeningIdealAnswersService],
  exports: [JobScreeningIdealAnswersService],
})
export class JobScreeningIdealAnswersModule {}
