import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { CertificationAreaRepository } from '@/common/certification-areas/repository';
import { CertificationAreasService } from './certification-areas.service';

describe('CertificationAreasService', () => {
  let service: CertificationAreasService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CertificationAreasService,
        {
          provide: CertificationAreaRepository,
          useValue: createMock<CertificationAreaRepository>(),
        },
      ],
    }).compile();

    service = module.get<CertificationAreasService>(CertificationAreasService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
