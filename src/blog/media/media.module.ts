import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { FileUploadModule } from '@/shared/modules';
import { MediaAdminController } from './controller';
import { MediaEntity } from './entity';
import { MediaRepository } from './repository';
import { MediaService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([MediaEntity], 'postgres'),
    FileUploadModule,
  ],
  controllers: [MediaAdminController],
  providers: [MediaService, MediaRepository],
  exports: [MediaService],
})
export class MediaModule {}
