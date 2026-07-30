import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactCertificationEntity } from '@/auth/contact-certifications/entity';
import { ContactCertificationsController } from './controller';
import { ContactCertificationsService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([ContactCertificationEntity], 'postgres')],
  controllers: [ContactCertificationsController],
  providers: [ContactCertificationsService],
  exports: [ContactCertificationsService],
})
export class ContactCertificationsModule {}
