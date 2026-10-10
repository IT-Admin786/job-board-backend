import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TagsAdminController, TagsPublicController } from './controller';
import { TagEntity } from './entity';
import { TagRepository } from './repository';
import { TagsService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([TagEntity], 'postgres')],
  controllers: [TagsAdminController, TagsPublicController],
  providers: [TagsService, TagRepository],
  exports: [TagsService],
})
export class TagsModule {}
