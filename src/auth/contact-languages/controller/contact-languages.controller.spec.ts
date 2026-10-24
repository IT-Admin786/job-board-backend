import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactLanguagesController } from '@/auth/contact-languages/controller';
import { ContactLanguagesService } from '@/auth/contact-languages/service';

describe('ContactLanguagesController', () => {
  let controller: ContactLanguagesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ContactLanguagesController],
      providers: [
        {
          provide: ContactLanguagesService,
          useValue: createMock<ContactLanguagesService>(),
        },
      ],
    }).compile();

    controller = module.get<ContactLanguagesController>(
      ContactLanguagesController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
