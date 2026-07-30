import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import { ContactAddressesController } from './controller';
import { ContactAddressesService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([ContactAddressEntity], 'postgres')],
  controllers: [ContactAddressesController],
  providers: [ContactAddressesService],
  exports: [ContactAddressesService],
})
export class ContactAddressesModule {}
