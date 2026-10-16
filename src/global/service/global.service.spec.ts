import {
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { SystemConfigsService } from '@/common/system-configs/service';
import { SystemConfigsModule } from '@/common/system-configs/system-configs.module';
import { JobsModule } from '@/job/jobs/jobs.module';
import { JobsService } from '@/job/jobs/service';
import { SchoolsModule } from '@/school/schools/schools.module';
import { SchoolsService } from '@/school/schools/service';
import { createTestingModule } from '@/shared/modules';
import { GlobalService } from './global.service';

describe('GlobalService', () => {
  let service: GlobalService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [JobsModule, SchoolsModule, SystemConfigsModule],
      providers: [GlobalService],
    });

    service = module.get(GlobalService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

describe('GlobalService.getLocationAutocomplete', () => {
  const findActiveValueByKey = jest.fn<Promise<string | null>, [string]>();
  const service = new GlobalService(
    {} as JobsService,
    {} as SchoolsService,
    { findActiveValueByKey } as unknown as SystemConfigsService,
  );
  let fetchMock: jest.SpyInstance<
    ReturnType<typeof fetch>,
    Parameters<typeof fetch>
  >;

  const location = (countryCode: string, extra: object = {}) => ({
    place_id: `${countryCode}-1`,
    display_name: `Place in ${countryCode}`,
    lat: '40.7',
    lon: '-74.0',
    address: { country_code: countryCode, ...extra },
  });

  const mockFetch = (body: unknown, status = 200) =>
    fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));

  beforeEach(() => {
    findActiveValueByKey.mockResolvedValue('us,ca,mx');
    fetchMock = jest.spyOn(global, 'fetch');
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should send countrycodes=us,ca,mx to LocationIQ', async () => {
    mockFetch([]);

    await service.getLocationAutocomplete({ search: 'Austin' });

    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.pathname.endsWith('/autocomplete')).toBe(true);
    expect(url.searchParams.get('countrycodes')).toBe('us,ca,mx');
    expect(url.searchParams.get('q')).toBe('Austin');
  });

  it('should read allowed countries from system config', async () => {
    findActiveValueByKey.mockResolvedValue(' CA , mx ');
    mockFetch([location('us'), location('ca'), location('mx')]);

    const result = await service.getLocationAutocomplete({ search: 'a' });

    expect(findActiveValueByKey).toHaveBeenCalledWith(
      'LOCATION_ALLOWED_COUNTRY_CODES',
    );
    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.searchParams.get('countrycodes')).toBe('ca,mx');
    expect(result.map((r) => r.address?.countryCode)).toEqual(['ca', 'mx']);
  });

  it.each([
    ['missing (no row)', null],
    ['inactive (deactivated row is not returned)', null],
    ['empty', ''],
    ['whitespace and commas only', ' , '],
    ['invalid country codes', 'usa,canada,1a,u'],
    ['wrong separator', 'us;ca'],
  ])(
    'should fall back to us,ca,mx when system config is %s',
    async (_, configValue) => {
      findActiveValueByKey.mockResolvedValue(configValue);
      mockFetch([
        location('us'),
        location('ca'),
        location('mx'),
        location('in'),
      ]);

      const result = await service.getLocationAutocomplete({ search: 'a' });

      expect(findActiveValueByKey).toHaveBeenCalledWith(
        'LOCATION_ALLOWED_COUNTRY_CODES',
      );
      const url = new URL(fetchMock.mock.calls[0][0] as string);
      expect(url.searchParams.get('countrycodes')).toBe('us,ca,mx');
      expect(result.map((r) => r.address?.countryCode)).toEqual([
        'us',
        'ca',
        'mx',
      ]);
    },
  );

  it('should keep valid codes and drop malformed or duplicate entries', async () => {
    findActiveValueByKey.mockResolvedValue('US, 1a ,usa,,mx, u,mx,in ');
    mockFetch([
      location('us'),
      location('mx'),
      location('in', { city: 'Mumbai' }),
      location('xx'),
      location('ca'),
    ]);

    const result = await service.getLocationAutocomplete({ search: 'a' });

    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.searchParams.get('countrycodes')).toBe('us,mx,in');
    // Backend filter enforces the exact same normalized list
    expect(result.map((r) => r.address?.countryCode)).toEqual([
      'us',
      'mx',
      'in',
    ]);
  });

  it('should reject India when it is not configured', async () => {
    mockFetch([location('in', { city: 'Mumbai' }), location('mx')]);

    const result = await service.getLocationAutocomplete({ search: 'mumbai' });

    expect(result.map((r) => r.address?.countryCode)).toEqual(['mx']);
  });

  it('should return US cities, states, addresses and ZIP codes in the existing format', async () => {
    mockFetch([
      location('us', { city: 'Austin', state: 'Texas', state_code: 'TX' }),
      location('us', { road: 'Main Street', postcode: '10007' }),
      location('US', { state: 'California' }),
    ]);

    const result = await service.getLocationAutocomplete({ search: 'a' });

    expect(result).toHaveLength(3);
    expect(result[0]).toMatchObject({
      placeId: 'us-1',
      displayName: 'Place in us',
      latitude: '40.7',
      longitude: '-74.0',
      address: {
        city: 'Austin',
        state: 'Texas',
        stateCode: 'TX',
        countryCode: 'us',
      },
    });
    expect(result[1].address?.zipCode).toBe('10007');
  });

  it('should allow Canadian and Mexican locations', async () => {
    mockFetch([
      location('ca', { city: 'Toronto', state: 'Ontario' }),
      location('mx', { city: 'Monterrey', state: 'Nuevo León' }),
    ]);

    const result = await service.getLocationAutocomplete({ search: 'a' });

    expect(result.map((r) => r.address?.countryCode)).toEqual(['ca', 'mx']);
    expect(result[0].address?.city).toBe('Toronto');
    expect(result[1].address?.city).toBe('Monterrey');
  });

  it('should exclude locations from unsupported countries', async () => {
    mockFetch([
      location('us', { city: 'Paris' }),
      location('fr', { city: 'Paris' }),
      location('in', { city: 'Mumbai', state: 'Maharashtra' }),
      location('gb', { city: 'London' }),
      location('br', { city: 'São Paulo' }),
    ]);

    const result = await service.getLocationAutocomplete({ search: 'a' });

    expect(result).toHaveLength(1);
    expect(result[0].address?.countryCode).toBe('us');
  });

  it('should accept uppercase or whitespace-padded country codes', async () => {
    mockFetch([location('US'), location(' ca '), location('\tMx\n')]);

    const result = await service.getLocationAutocomplete({ search: 'a' });

    expect(result).toHaveLength(3);
  });

  it('should reject missing or malformed country data', async () => {
    mockFetch([
      { place_id: 'no-address' },
      { place_id: 'empty-address', address: {} },
      location(''),
      location('usa'),
      location('u s'),
      location('us,ca'),
      location('can'),
    ]);

    const result = await service.getLocationAutocomplete({ search: 'a' });

    expect(result).toEqual([]);
  });

  it('should return an empty array for empty results', async () => {
    mockFetch([]);
    await expect(
      service.getLocationAutocomplete({ search: 'zzz' }),
    ).resolves.toEqual([]);
  });

  it('should return an empty array when LocationIQ responds 404', async () => {
    mockFetch({ error: 'Unable to geocode' }, 404);
    await expect(
      service.getLocationAutocomplete({ search: 'zzz' }),
    ).resolves.toEqual([]);
  });

  it('should throw BadRequestException when LocationIQ responds 400', async () => {
    mockFetch({ error: 'Invalid' }, 400);
    await expect(
      service.getLocationAutocomplete({ search: 'a' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('should throw InternalServerErrorException on other LocationIQ failures', async () => {
    mockFetch({ error: 'Down' }, 500);
    await expect(
      service.getLocationAutocomplete({ search: 'a' }),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });

  it('should throw InternalServerErrorException on an invalid response body', async () => {
    mockFetch({ not: 'an array' });
    await expect(
      service.getLocationAutocomplete({ search: 'a' }),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });
});
