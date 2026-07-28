import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import { ContactAddressesService } from '@/auth/contact-addresses/services';
import { ContactAddressesController } from '@/auth/contact-addresses/controllers';

@Module({
  imports: [TypeOrmModule.forFeature([ContactAddressEntity])],
  controllers: [ContactAddressesController],
  providers: [ContactAddressesService],
  exports: [ContactAddressesService],
})
export class ContactAddressesModule {}
