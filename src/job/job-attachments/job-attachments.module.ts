import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JobAttachmentEntity } from './entity';
import { JobAttachmentRepository } from './repository';
import { JobAttachmentsService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([JobAttachmentEntity], 'postgres')],
  providers: [JobAttachmentRepository, JobAttachmentsService],
  exports: [JobAttachmentsService],
})
export class JobAttachmentsModule {}
