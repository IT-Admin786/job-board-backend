import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactDocumentEntity } from '@/auth/contact-documents/entity';
import { ContactDocumentRepository } from '@/auth/contact-documents/repository';
import { ContactDocumentsPublicController } from './controller';
import { ContactDocumentsService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([ContactDocumentEntity], 'postgres')],
  controllers: [ContactDocumentsPublicController],
  providers: [ContactDocumentsService, ContactDocumentRepository],
  exports: [ContactDocumentsService],
})
export class ContactDocumentsModule {}
