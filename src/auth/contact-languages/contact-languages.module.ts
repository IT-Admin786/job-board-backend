import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactLanguageEntity } from '@/auth/contact-languages/entity';
import { ContactLanguagesController } from './controller';
import { ContactLanguagesService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([ContactLanguageEntity], 'postgres')],
  controllers: [ContactLanguagesController],
  providers: [ContactLanguagesService],
  exports: [ContactLanguagesService],
})
export class ContactLanguagesModule {}
