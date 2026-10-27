import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactReferencesService } from '@/auth/contact-references/service';
import { ContactReferencesController } from './contact-references.controller';

describe('ContactReferencesController', () => {
  let controller: ContactReferencesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ContactReferencesController],
      providers: [
        {
          provide: ContactReferencesService,
          useValue: createMock<ContactReferencesService>(),
        },
      ],
    }).compile();

    controller = module.get<ContactReferencesController>(
      ContactReferencesController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
