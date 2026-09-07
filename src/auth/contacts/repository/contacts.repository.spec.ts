import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { createTestingModule } from '@/shared/modules';
import { ContactRepository } from './contacts.repository';

describe('ContactRepository', () => {
  let repository: ContactRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      entities: [ContactEntity],
      providers: [ContactRepository],
    });

    repository = module.get<ContactRepository>(ContactRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
