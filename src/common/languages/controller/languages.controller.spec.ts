import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { LanguagesController } from '@/common/languages/controller';
import { LanguageEntity } from '@/common/languages/entity';
import { LanguageRepository } from '@/common/languages/repository';
import { LanguagesService } from '@/common/languages/service';
import { createTestingModule } from '@/shared/modules';

describe('LanguagesController', () => {
  let controller: LanguagesController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [LanguageEntity],
      controllers: [LanguagesController],
      providers: [LanguagesService, LanguageRepository],
    });

    controller = module.get(LanguagesController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
