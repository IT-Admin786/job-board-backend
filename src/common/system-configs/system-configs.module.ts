import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SystemConfigsService } from '@/common/system-configs/service';
import { SystemConfigsController } from '@/common/system-configs/controller';
import { SystemConfigRepository } from '@/common/system-configs/repository';
import { SystemConfigEntity } from '@/common/system-configs/entity';

@Module({
  imports: [TypeOrmModule.forFeature([SystemConfigEntity], 'postgres')],
  controllers: [SystemConfigsController],
  providers: [SystemConfigsService, SystemConfigRepository],
  exports: [SystemConfigsService],
})
export class SystemConfigsModule {}
