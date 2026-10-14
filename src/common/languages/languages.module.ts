import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { LanguagesController } from '@/common/languages/controller';
import { LanguageEntity } from '@/common/languages/entity';
import { LanguageRepository } from '@/common/languages/repository';
import { LanguagesService } from '@/common/languages/service';

@Module({
  imports: [TypeOrmModule.forFeature([LanguageEntity], 'postgres')],
  controllers: [LanguagesController],
  providers: [LanguagesService, LanguageRepository],
  exports: [LanguagesService],
})
export class LanguagesModule {}
