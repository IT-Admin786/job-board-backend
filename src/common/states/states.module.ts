import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { StatesService } from '@/common/states/service';
import { StatesController } from '@/common/states/controller';
import { StateEntity } from '@/common/states/entities';
import { StateRepository } from '@/common/states/repository';

@Module({
  imports: [TypeOrmModule.forFeature([StateEntity], 'postgres')],
  controllers: [StatesController],
  providers: [StatesService, StateRepository],
  exports: [StatesService],
})
export class StatesModule {}
