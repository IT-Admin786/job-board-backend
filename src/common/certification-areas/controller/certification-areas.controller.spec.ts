import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { CertificationAreasService } from '@/common/certification-areas/service';
import { CertificationAreasController } from './certification-areas.controller';

describe('CertificationAreasController', () => {
  let controller: CertificationAreasController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CertificationAreasController],
      providers: [
        {
          provide: CertificationAreasService,
          useValue: createMock<CertificationAreasService>(),
        },
      ],
    }).compile();

    controller = module.get<CertificationAreasController>(
      CertificationAreasController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
