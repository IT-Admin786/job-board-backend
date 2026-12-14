import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  PROFILE_IMAGE_CLEANUP_JOB_OPTIONS,
  PROFILE_IMAGE_CLEANUP_QUEUE,
} from '@/shared/constants';
import { ProfileImageCleanupEntity } from './entity';
import { ProfileImageCleanupRepository } from './repository';
import { ProfileImageCleanupsService } from './service';
import { ProfileImageCleanupsProcessor } from './service/profile-image-cleanups.processor';

// Requires QueueModule (Redis connection) in the app.
@Module({
  imports: [
    TypeOrmModule.forFeature([ProfileImageCleanupEntity], 'postgres'),
    BullModule.registerQueue({
      name: PROFILE_IMAGE_CLEANUP_QUEUE,
      defaultJobOptions: PROFILE_IMAGE_CLEANUP_JOB_OPTIONS,
    }),
  ],
  providers: [
    ProfileImageCleanupRepository,
    ProfileImageCleanupsService,
    ProfileImageCleanupsProcessor,
  ],
  exports: [ProfileImageCleanupsService],
})
export class ProfileImageCleanupsModule {}
