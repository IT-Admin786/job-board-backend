import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { ContactRepository } from '@/auth/contacts/repository';
import { EmailsModule } from '@/auth/emails/emails.module';
import { MobileNumbersModule } from '@/auth/mobile-numbers/mobile-numbers.module';
import { RolesModule } from '@/auth/roles/roles.module';
import { SchoolsModule } from '@/school/schools/schools.module';
import { createTestingModule } from '@/shared/modules';
import { ContactsService } from './contacts.service';

describe('ContactsService', () => {
  let service: ContactsService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      imports: [RolesModule, SchoolsModule, EmailsModule, MobileNumbersModule],
      entities: [ContactEntity],
      providers: [ContactRepository, ContactsService],
    });

    service = module.get<ContactsService>(ContactsService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
