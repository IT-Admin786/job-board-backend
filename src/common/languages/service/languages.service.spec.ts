import { DataSource } from 'typeorm';
import { getDataSourceToken } from '@nestjs/typeorm';

import { LanguagesService } from '@/common/languages/service';
import { createTestingModule } from '@/shared/modules';
import { LanguageEntity } from '@/common/languages/entities';
import { LanguageRepository } from '@/common/languages/repository';

describe('LanguagesService', () => {
  let service: LanguagesService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [LanguageEntity],
      providers: [LanguageRepository, LanguagesService],
    });

    service = module.get(LanguagesService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
