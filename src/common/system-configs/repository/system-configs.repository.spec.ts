import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { SystemConfigEntity } from '@/common/system-configs/entity';
import { SystemConfigRepository } from '@/common/system-configs/repository';
import { createTestingModule } from '@/shared/modules';

describe('RepositoryService', () => {
  let service: SystemConfigRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [SystemConfigEntity],
      providers: [SystemConfigRepository],
    });

    service = module.get(SystemConfigRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
