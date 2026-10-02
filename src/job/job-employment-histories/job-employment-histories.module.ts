import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  JobEmploymentHistoriesAdminController,
  JobEmploymentHistoriesPublicController,
} from './controller';
import { JobEmploymentHistoryEntity } from './entity';
import { JobEmploymentHistoriesService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([JobEmploymentHistoryEntity], 'postgres')],
  controllers: [
    JobEmploymentHistoriesAdminController,
    JobEmploymentHistoriesPublicController,
  ],
  providers: [JobEmploymentHistoriesService],
  exports: [JobEmploymentHistoriesService],
})
export class JobEmploymentHistoriesModule {}
