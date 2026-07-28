import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { LanguagesService } from '@/common/languages/service';
import { LanguagesController } from '@/common/languages/controller';
import { LanguageRepository } from '@/common/languages/repository';
import { LanguageEntity } from '@/common/languages/entities';

@Module({
  imports: [TypeOrmModule.forFeature([LanguageEntity], 'postgres')],
  controllers: [LanguagesController],
  providers: [LanguagesService, LanguageRepository],
  exports: [LanguagesService],
})
export class LanguagesModule {}
