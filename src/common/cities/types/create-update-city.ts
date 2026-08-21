import { CreateCityDto } from '@/common/cities/dto';

export type CityCreate = Omit<CreateCityDto, 'deactivated'> & {
  deactivatedAt: Date | null;
};

export type CityUpdate = Partial<CityCreate>;
