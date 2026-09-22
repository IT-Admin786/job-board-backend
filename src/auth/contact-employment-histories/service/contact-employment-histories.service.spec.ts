import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactEmploymentHistoryRepository } from '@/auth/contact-employment-histories/repository';
import { createTestingModule } from '@/shared/modules';
import { ContactEmploymentHistoriesService } from './contact-employment-histories.service';

describe('ContactEmploymentHistoriesService', () => {
  let service: ContactEmploymentHistoriesService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      entities: [ContactEmploymentHistoryEntity],
      providers: [
        ContactEmploymentHistoryRepository,
        ContactEmploymentHistoriesService,
      ],
    });

    service = module.get<ContactEmploymentHistoriesService>(
      ContactEmploymentHistoriesService,
    );
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
