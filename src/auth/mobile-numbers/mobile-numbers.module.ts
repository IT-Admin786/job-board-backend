import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { MobileNumbersController } from './controller';
import { MobileNumberEntity } from './entity';
import { MobileNumberRepository } from './repository';
import { MobileNumbersService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([MobileNumberEntity], 'postgres')],
  controllers: [MobileNumbersController],
  providers: [MobileNumbersService, MobileNumberRepository],
  exports: [MobileNumbersService],
})
export class MobileNumbersModule {}
