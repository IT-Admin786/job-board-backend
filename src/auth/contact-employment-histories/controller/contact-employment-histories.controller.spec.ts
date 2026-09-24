import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactEmploymentHistoryRepository } from '@/auth/contact-employment-histories/repository';
import { ContactEmploymentHistoriesService } from '@/auth/contact-employment-histories/service';
import { createTestingModule } from '@/shared/modules';
import { ContactEmploymentHistoriesController } from './contact-employment-histories.controller';

describe('ContactEmploymentHistoriesController', () => {
  let controller: ContactEmploymentHistoriesController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      entities: [ContactEmploymentHistoryEntity],
      controllers: [ContactEmploymentHistoriesController],
      providers: [
        ContactEmploymentHistoryRepository,
        ContactEmploymentHistoriesService,
      ],
    });

    controller = module.get<ContactEmploymentHistoriesController>(
      ContactEmploymentHistoriesController,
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
