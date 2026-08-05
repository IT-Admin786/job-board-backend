import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { CertificationAreaEntity } from '@/common/certification-areas/entity';
import { CertificationAreaRepository } from '@/common/certification-areas/repository';
import { CertificationAreasService } from '@/common/certification-areas/service';
import { createTestingModule } from '@/shared/modules';
import { CertificationAreasController } from './certification-areas.controller';

describe('CertificationAreasController', () => {
  let controller: CertificationAreasController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [CertificationAreaEntity],
      controllers: [CertificationAreasController],
      providers: [CertificationAreasService, CertificationAreaRepository],
    });

    controller = module.get(CertificationAreasController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
