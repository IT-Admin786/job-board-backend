import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { MasterEntity } from '@/common/masters/entity';
import { MasterRepository } from '@/common/masters/repository';
import { MastersService } from '@/common/masters/service';
import { createTestingModule } from '@/shared/modules';

describe('MastersService', () => {
  let service: MastersService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [MasterEntity],
      providers: [MastersService, MasterRepository],
    });

    service = module.get<MastersService>(MastersService);

    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
