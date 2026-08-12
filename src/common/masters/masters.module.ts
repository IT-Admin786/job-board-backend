import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { MastersController } from '@/common/masters/controller';
import { MasterEntity } from '@/common/masters/entity';
import { MasterRepository } from '@/common/masters/repository';
import { MastersService } from '@/common/masters/service';

@Module({
  imports: [TypeOrmModule.forFeature([MasterEntity], 'postgres')],
  controllers: [MastersController],
  providers: [MastersService, MasterRepository],
  exports: [MastersService],
})
export class MastersModule {}
