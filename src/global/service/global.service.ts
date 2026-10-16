import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';

import { SystemConfigsService } from '@/common/system-configs/service';
import { env } from '@/env';
import {
  LocationAutocompleteDto,
  LocationResponseDto,
  LocationReverseDto,
  MetricsResponseDto,
} from '@/global/dto';
import {
  locationAutocompleteDataSchema,
  locationAutocompleteSchema,
  LocationIQAutocomplete,
} from '@/global/schemas';
import { JobsService } from '@/job/jobs/service';
import { JobStatusEnum } from '@/job/types';
import { SchoolsService } from '@/school/schools/service';
import {
  DEFAULT_LOCATION_ALLOWED_COUNTRY_CODES,
  DEFAULT_PAGE_LIMIT,
  LOCATION_ALLOWED_COUNTRY_CODES_CONFIG_KEY,
} from '@/shared/constants';

@Injectable()
export class GlobalService {
  constructor(
    private readonly jobService: JobsService,
    private readonly schoolService: SchoolsService,
    private readonly systemConfigsService: SystemConfigsService,
  ) {}

  async getMetrics(): Promise<MetricsResponseDto> {
    const openRoles = await this.jobService.count({
      status: JobStatusEnum.OPEN,
    });

    const localEmployers = await this.schoolService.count({});

    // Need to implement the job application first for this
    const candidatesHired = 100;

    return {
      openRoles,
      localEmployers,
      candidatesHired,
    };
  }

  async getLocationReverse(
    dto: LocationReverseDto,
  ): Promise<LocationResponseDto | null> {
    const apiUrl = new URL(`${env.LOCATION_IQ_BASE_API_URL}/reverse`);
    const searchParams = apiUrl.searchParams;
    searchParams.append('key', env.LOCATION_IQ_ACCESS_TOKEN);
    searchParams.append('lat', dto.latitude);
    searchParams.append('lon', dto.longitude);
    searchParams.append('format', 'json');

    const response = await fetch(apiUrl.toString());

    if (response.ok) {
      const { data, success, error } = locationAutocompleteSchema.safeParse(
        await response.json(),
      );
      if (success) {
        return this.mapLocationResponseToLocationDto(data);
      } else {
        console.error(
          '[ERROR] Zod error while parsing location autocomplete: ',
          error,
        );
        throw new InternalServerErrorException();
      }
    }

    switch (response.status) {
      case 400:
        throw new BadRequestException();
      case 404:
        return null;
      default:
        throw new InternalServerErrorException();
    }
  }

  async getLocationAutocomplete(
    dto: LocationAutocompleteDto,
  ): Promise<LocationResponseDto[]> {
    const allowedCountryCodes = await this.getAllowedCountryCodes();

    const apiUrl = new URL(`${env.LOCATION_IQ_BASE_API_URL}/autocomplete`);
    apiUrl.searchParams.append('key', env.LOCATION_IQ_ACCESS_TOKEN);
    apiUrl.searchParams.append('q', dto.search);
    apiUrl.searchParams.append(
      'limit',
      dto.limit?.toString() ?? DEFAULT_PAGE_LIMIT.toString(),
    );
    apiUrl.searchParams.append('dedupe', '1');
    apiUrl.searchParams.append('countrycodes', allowedCountryCodes.join(','));

    const response = await fetch(apiUrl.toString());
    if (response.ok) {
      const { data, success, error } = locationAutocompleteDataSchema.safeParse(
        await response.json(),
      );

      if (success) {
        // Defensive: drop anything LocationIQ returns outside the allowed countries
        return data
          .filter((autocomplete) =>
            this.isAllowedCountry(autocomplete, allowedCountryCodes),
          )
          .map((autocomplete) => {
            return this.mapLocationResponseToLocationDto(autocomplete);
          });
      } else {
        console.error(
          '[ERROR] Zod error while parsing location autocomplete: ',
          error,
        );
        throw new InternalServerErrorException();
      }
    } else {
      console.error(
        '[ERROR] Location autocomplete request failed with status: ',
        response.status,
      );
      switch (response.status) {
        case 400:
          throw new BadRequestException();
        case 404:
          return [];
        default:
          throw new InternalServerErrorException();
      }
    }
  }

  async getAllowedCountryCodes(): Promise<string[]> {
    const configValue = await this.systemConfigsService.findActiveValueByKey(
      LOCATION_ALLOWED_COUNTRY_CODES_CONFIG_KEY,
    );

    // Invalid entries are dropped individually; valid ones in the same value are kept
    const countryCodes = [
      ...new Set(
        (configValue ?? '')
          .split(',')
          .map((countryCode) => countryCode.trim().toLowerCase())
          .filter((countryCode) => /^[a-z]{2}$/.test(countryCode)),
      ),
    ];

    return countryCodes.length > 0
      ? countryCodes
      : DEFAULT_LOCATION_ALLOWED_COUNTRY_CODES;
  }

  isAllowedCountry(
    autocomplete: LocationIQAutocomplete,
    allowedCountryCodes: string[],
  ): boolean {
    const countryCode = autocomplete.address?.country_code;
    return (
      typeof countryCode === 'string' &&
      allowedCountryCodes.includes(countryCode.trim().toLowerCase())
    );
  }

  mapLocationResponseToLocationDto(
    autocomplete: LocationIQAutocomplete,
  ): LocationResponseDto {
    return {
      placeId: autocomplete.place_id,
      osmId: autocomplete.osm_id,
      displayName: autocomplete.display_name,
      displayPlace: autocomplete.display_place,
      displayAddress: autocomplete.display_address,
      latitude: autocomplete.lat,
      longitude: autocomplete.lon,
      osmType: autocomplete.osm_type,
      boundingBox: autocomplete.boundingbox,
      licence: autocomplete.licence,
      class: autocomplete.class,
      type: autocomplete.type,
      address: {
        name: autocomplete.address?.name,
        city: autocomplete.address?.city,
        state: autocomplete.address?.state,
        stateCode: autocomplete.address?.state_code,
        country: autocomplete.address?.country,
        countryCode: autocomplete.address?.country_code,
        county: autocomplete.address?.county,
        road: autocomplete.address?.road,
        suburb: autocomplete.address?.suburb,
        neighbourhood: autocomplete.address?.neighbourhood,
        zipCode: autocomplete.address?.postcode,
      },
    };
  }
}
