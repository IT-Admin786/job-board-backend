import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { CertificationAreaTypeRepository } from '@/common/certification-area-types/repository';
import { CertificationAreaTypesService } from './certification-area-types.service';

describe('CertificationAreaTypesService', () => {
  let service: CertificationAreaTypesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CertificationAreaTypesService,
        {
          provide: CertificationAreaTypeRepository,
          useValue: createMock<CertificationAreaTypeRepository>(),
        },
      ],
    }).compile();

    service = module.get<CertificationAreaTypesService>(
      CertificationAreaTypesService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
