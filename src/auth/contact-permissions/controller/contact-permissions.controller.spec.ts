import { Test, TestingModule } from '@nestjs/testing';

import { ContactPermissionsController } from '@/auth/contact-permissions/controller';
import { ContactPermissionsService } from '@/auth/contact-permissions/service';

describe('ContactPermissionsController', () => {
  let controller: ContactPermissionsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ContactPermissionsController],
      providers: [ContactPermissionsService],
    }).compile();

    controller = module.get<ContactPermissionsController>(
      ContactPermissionsController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
