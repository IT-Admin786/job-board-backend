import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { CertificationAreaTypesService } from '@/common/certification-area-types/service';
import { CertificationAreaTypesController } from './certification-area-types.controller';

describe('CertificationAreaTypesController', () => {
  let controller: CertificationAreaTypesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CertificationAreaTypesController],
      providers: [
        {
          provide: CertificationAreaTypesService,
          useValue: createMock<CertificationAreaTypesService>(),
        },
      ],
    }).compile();

    controller = module.get<CertificationAreaTypesController>(
      CertificationAreaTypesController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
