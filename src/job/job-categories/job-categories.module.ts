import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  JobCategoriesAdminController,
  JobCategoriesPublicController,
} from './controller';
import { JobCategoryEntity } from './entity';
import { JobCategoryRepository } from './repository';
import { JobCategoriesService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([JobCategoryEntity], 'postgres')],
  controllers: [JobCategoriesAdminController, JobCategoriesPublicController],
  providers: [JobCategoriesService, JobCategoryRepository],
  exports: [JobCategoriesService],
})
export class JobCategoriesModule {}
