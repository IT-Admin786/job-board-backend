import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactEmploymentHistoryRepository } from '@/auth/contact-employment-histories/repository';
import { ContactsModule } from '@/auth/contacts/contacts.module';
import { SchoolsModule } from '@/school/schools/schools.module';
import {
  ContactEmploymentHistoriesCandidateController,
  ContactEmploymentHistoriesController,
} from './controller';
import { ContactEmploymentHistoriesService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ContactEmploymentHistoryEntity], 'postgres'),
    ContactsModule,
    SchoolsModule,
  ],
  controllers: [
    ContactEmploymentHistoriesController,
    ContactEmploymentHistoriesCandidateController,
  ],
  providers: [
    ContactEmploymentHistoriesService,
    ContactEmploymentHistoryRepository,
  ],
  exports: [ContactEmploymentHistoriesService],
})
export class ContactEmploymentHistoriesModule {}
