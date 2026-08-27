import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactsModule } from '@/auth/contacts/contacts.module';
import { JobsController } from '@/job/jobs/controller';
import { JobEntity } from '@/job/jobs/entity';
import { JobRepository } from '@/job/jobs/repository';
import { JobsService } from '@/job/jobs/service';
import { AddressesModule } from '@/school/addresses/addresses.module';
import { SchoolsModule } from '@/school/schools/schools.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobEntity], 'postgres'),
    SchoolsModule,
    ContactsModule,
    AddressesModule,
  ],
  controllers: [JobsController],
  providers: [JobsService, JobRepository],
  exports: [JobsService],
})
export class JobsModule {}
