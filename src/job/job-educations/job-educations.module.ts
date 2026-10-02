import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  JobEducationsAdminController,
  JobEducationsPublicController,
} from './controller';
import { JobEducationEntity } from './entity';
import { JobEducationsService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([JobEducationEntity], 'postgres')],
  controllers: [JobEducationsAdminController, JobEducationsPublicController],
  providers: [JobEducationsService],
  exports: [JobEducationsService],
})
export class JobEducationsModule {}
