import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { CertificationAreaTypeEntity } from '@/common/certification-area-types/entity';
import { CertificationAreaTypeRepository } from '@/common/certification-area-types/repository';
import { CertificationAreaTypesService } from '@/common/certification-area-types/service';
import { createTestingModule } from '@/shared/modules';
import { CertificationAreaTypesController } from './certification-area-types.controller';

describe('CertificationAreaTypesController', () => {
  let controller: CertificationAreaTypesController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [CertificationAreaTypeEntity],
      controllers: [CertificationAreaTypesController],
      providers: [
        CertificationAreaTypesService,
        CertificationAreaTypeRepository,
      ],
    });

    controller = module.get(CertificationAreaTypesController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
