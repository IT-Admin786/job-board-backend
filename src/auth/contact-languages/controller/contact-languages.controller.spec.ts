import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { ContactLanguagesController } from '@/auth/contact-languages/controller';
import { ContactLanguageEntity } from '@/auth/contact-languages/entity';
import { ContactLanguageRepository } from '@/auth/contact-languages/repository';
import { ContactLanguagesService } from '@/auth/contact-languages/service';
import { createTestingModule } from '@/shared/modules';

describe('ContactLanguagesController', () => {
  let controller: ContactLanguagesController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      entities: [ContactLanguageEntity],
      controllers: [ContactLanguagesController],
      providers: [ContactLanguageRepository, ContactLanguagesService],
    });

    controller = module.get<ContactLanguagesController>(
      ContactLanguagesController,
    );
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
