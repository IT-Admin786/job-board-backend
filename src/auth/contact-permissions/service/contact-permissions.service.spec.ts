import { Test, TestingModule } from '@nestjs/testing';

import { ContactPermissionsService } from '@/auth/contact-permissions/service';

describe('ContactPermissionsService', () => {
  let service: ContactPermissionsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ContactPermissionsService],
    }).compile();

    service = module.get<ContactPermissionsService>(ContactPermissionsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
