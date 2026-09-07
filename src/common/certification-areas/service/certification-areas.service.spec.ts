import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { CertificationAreaEntity } from '@/common/certification-areas/entity';
import { CertificationAreaRepository } from '@/common/certification-areas/repository';
import { createTestingModule } from '@/shared/modules';
import { CertificationAreasService } from './certification-areas.service';

describe('CertificationAreasService', () => {
  let service: CertificationAreasService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [CertificationAreaEntity],
      providers: [CertificationAreaRepository, CertificationAreasService],
    });

    service = module.get(CertificationAreasService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
