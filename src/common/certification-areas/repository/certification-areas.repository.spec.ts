import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { CertificationAreaEntity } from '@/common/certification-areas/entity';
import { createTestingModule } from '@/shared/modules';
import { CertificationAreaRepository } from './certification-areas.repository';

describe('CertificationAreaRepository Integration Test', () => {
  let service: CertificationAreaRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [CertificationAreaEntity],
      providers: [CertificationAreaRepository],
    });

    service = module.get(CertificationAreaRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
