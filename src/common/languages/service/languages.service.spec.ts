import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { LanguageEntity } from '@/common/languages/entity';
import { LanguageRepository } from '@/common/languages/repository';
import { LanguagesService } from '@/common/languages/service';
import { createTestingModule } from '@/shared/modules';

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
