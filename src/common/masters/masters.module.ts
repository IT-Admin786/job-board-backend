import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { MastersController } from '@/common/masters/controller';
import { MasterEntity } from '@/common/masters/entity';
import { MastersService } from '@/common/masters/service';

@Module({
  imports: [TypeOrmModule.forFeature([MasterEntity], 'postgres')],
  controllers: [MastersController],
  providers: [MastersService],
  exports: [MastersService],
})
export class MastersModule {}
