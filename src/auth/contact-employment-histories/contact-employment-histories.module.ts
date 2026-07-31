import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactEmploymentHistoriesController } from '@/auth/contact-employment-histories/controller';
import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactEmploymentHistoriesService } from '@/auth/contact-employment-histories/service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ContactEmploymentHistoryEntity], 'postgres'),
  ],
  controllers: [ContactEmploymentHistoriesController],
  providers: [ContactEmploymentHistoriesService],
  exports: [ContactEmploymentHistoriesService],
})
export class ContactEmploymentHistoriesModule {}
