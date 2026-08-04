import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { CertificationAreaTypeEntity } from '@/common/certification-area-types/entity';
import { createTestingModule } from '@/shared/modules';
import { CertificationAreaTypeRepository } from './certification-area-types.repository';

describe('CertificationAreaTypeRepository Integration Test', () => {
  let service: CertificationAreaTypeRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [CertificationAreaTypeEntity],
      providers: [CertificationAreaTypeRepository],
    });

    service = module.get(CertificationAreaTypeRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
