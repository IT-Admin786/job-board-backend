import { DataSource } from 'typeorm';
import { CountryRepository } from './countries.repository';
import { getDataSourceToken } from '@nestjs/typeorm';
import { CountryEntity } from '../entities';
import { createTestingModule } from '@/shared/modules';

describe('CountryRepository Integration Test', () => {
  let repository: CountryRepository;

  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [CountryEntity],
      providers: [CountryRepository],
    });

    repository = module.get(CountryRepository);

    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
