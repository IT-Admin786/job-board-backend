import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactEducationsService } from '@/auth/contact-educations/service';
import { ContactEducationsController } from './contact-educations.controller';

describe('ContactEducationsController', () => {
  let controller: ContactEducationsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ContactEducationsController],
      providers: [
        {
          provide: ContactEducationsService,
          useValue: createMock<ContactEducationsService>(),
        },
      ],
    }).compile();

    controller = module.get<ContactEducationsController>(
      ContactEducationsController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
