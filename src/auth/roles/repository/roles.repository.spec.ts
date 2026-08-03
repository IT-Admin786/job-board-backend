import { Test, TestingModule } from '@nestjs/testing';

import { RoleRepository } from './roles.repository';

describe('RepositoryService', () => {
  let repository: RoleRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [RoleRepository],
    }).compile();

    repository = module.get<RoleRepository>(RoleRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
