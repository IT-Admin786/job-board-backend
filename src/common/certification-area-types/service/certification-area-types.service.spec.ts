import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { CertificationAreaTypeEntity } from '@/common/certification-area-types/entity';
import { CertificationAreaTypeRepository } from '@/common/certification-area-types/repository';
import { createTestingModule } from '@/shared/modules';
import { CertificationAreaTypesService } from './certification-area-types.service';

describe('CertificationAreaTypesService', () => {
  let service: CertificationAreaTypesService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [CertificationAreaTypeEntity],
      providers: [
        CertificationAreaTypesService,
        CertificationAreaTypeRepository,
      ],
    });

    service = module.get(CertificationAreaTypesService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
