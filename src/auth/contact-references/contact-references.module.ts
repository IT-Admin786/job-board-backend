import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactReferenceEntity } from '@/auth/contact-references/entity/contact-references.entity';
import { ContactReferencesController } from './controller';
import { ContactReferencesService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([ContactReferenceEntity], 'postgres')],
  controllers: [ContactReferencesController],
  providers: [ContactReferencesService],
  exports: [ContactReferencesService],
})
export class ContactReferencesModule {}
