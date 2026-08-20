import { CreateCountryDto } from '@/common/countries/dto';

export type CountryCreate = Omit<CreateCountryDto, 'deactivated'> & {
  deactivatedAt: Date | null;
};

export type CountryUpdate = Partial<CountryCreate>;
