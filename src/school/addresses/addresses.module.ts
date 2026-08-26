import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AddressesController } from './controller';
import { AddressEntity } from './entity';
import { AddressRepository } from './repository';
import { AddressesService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([AddressEntity], 'postgres')],
  controllers: [AddressesController],
  providers: [AddressesService, AddressRepository],
  exports: [AddressesService],
})
export class AddressesModule {}
