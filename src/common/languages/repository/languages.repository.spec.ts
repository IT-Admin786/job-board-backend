import { DataSource } from 'typeorm';
import { getDataSourceToken } from '@nestjs/typeorm';

import { LanguageRepository } from '@/common/languages/repository';
import { createTestingModule } from '@/shared/modules';
import { LanguageEntity } from '@/common/languages/entities';

describe('LanguageRepository Integration Test', () => {
  let service: LanguageRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [LanguageEntity],
      providers: [LanguageRepository],
    });

    service = module.get(LanguageRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
