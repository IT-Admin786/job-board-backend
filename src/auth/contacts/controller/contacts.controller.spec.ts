import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { ContactRepository } from '@/auth/contacts/repository';
import { ContactsService } from '@/auth/contacts/service';
import { EmailsModule } from '@/auth/emails/emails.module';
import { MobileNumbersModule } from '@/auth/mobile-numbers/mobile-numbers.module';
import { RolesModule } from '@/auth/roles/roles.module';
import { SchoolsModule } from '@/school/schools/schools.module';
import { createTestingModule } from '@/shared/modules';
import { ContactsController } from './contacts.controller';

describe('ContactsController', () => {
  let controller: ContactsController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      imports: [EmailsModule, SchoolsModule, MobileNumbersModule, RolesModule],
      controllers: [ContactsController],
      entities: [ContactEntity],
      providers: [ContactRepository, ContactsService],
    });

    controller = module.get<ContactsController>(ContactsController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
