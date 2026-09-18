import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { ContactLanguageEntity } from '@/auth/contact-languages/entity';
import { ContactLanguageRepository } from '@/auth/contact-languages/repository';
import { ContactLanguagesService } from '@/auth/contact-languages/service';
import { createTestingModule } from '@/shared/modules';

describe('ContactLanguagesService', () => {
  let service: ContactLanguagesService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      entities: [ContactLanguageEntity],
      providers: [ContactLanguageRepository, ContactLanguagesService],
    });

    service = module.get<ContactLanguagesService>(ContactLanguagesService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
