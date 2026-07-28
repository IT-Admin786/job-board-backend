import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { LanguageEntity } from '@/common/languages/entity';
import { LanguageRepository } from '@/common/languages/repository';
import { createTestingModule } from '@/shared/modules';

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
