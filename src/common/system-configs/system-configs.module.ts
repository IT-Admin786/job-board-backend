import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  SystemConfigsController,
  SystemConfigsPublicController,
} from '@/common/system-configs/controller';
import { SystemConfigEntity } from '@/common/system-configs/entity';
import { SystemConfigRepository } from '@/common/system-configs/repository';
import { SystemConfigsService } from '@/common/system-configs/service';

@Module({
  imports: [TypeOrmModule.forFeature([SystemConfigEntity], 'postgres')],
  controllers: [SystemConfigsController, SystemConfigsPublicController],
  providers: [SystemConfigsService, SystemConfigRepository],
  exports: [SystemConfigsService],
})
export class SystemConfigsModule {}
