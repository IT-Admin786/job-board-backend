import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { ContactRepository } from '@/auth/contacts/repository';
import { ContactsService } from '@/auth/contacts/service';
import { RoleEntity } from '@/auth/roles/entity';
import { RoleRepository } from '@/auth/roles/repository';
import { RolesService } from '@/auth/roles/service';
import { createTestingModule } from '@/shared/modules';
import { ContactsController } from './contacts.controller';

describe('ContactsController', () => {
  let controller: ContactsController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      controllers: [ContactsController],
      entities: [ContactEntity, RoleEntity],
      providers: [
        ContactRepository,
        ContactsService,
        RoleRepository,
        RolesService,
      ],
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
