import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';

import { env } from '@/env';
import {
  LocationAutocompleteDto,
  LocationResponseDto,
  MetricsResponseDto,
} from '@/global/dto';
import { locationAutocompleteDataSchema } from '@/global/schemas';
import { JobsService } from '@/job/jobs/service';
import { JobStatusEnum } from '@/job/types';
import { SchoolsService } from '@/school/schools/service';
import { DEFAULT_PAGE_LIMIT } from '@/shared/constants';

@Injectable()
export class GlobalService {
  constructor(
    private readonly jobService: JobsService,
    private readonly schoolService: SchoolsService,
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

  async getLocationAutocomplete(
    dto: LocationAutocompleteDto,
  ): Promise<LocationResponseDto[]> {
    const apiUrl = new URL(`${env.LOCATION_IQ_BASE_API_URL}/autocomplete`);
    apiUrl.searchParams.append('key', env.LOCATION_IQ_ACCESS_TOKEN);
    apiUrl.searchParams.append('q', dto.search);
    apiUrl.searchParams.append(
      'limit',
      dto.limit?.toString() ?? DEFAULT_PAGE_LIMIT.toString(),
    );
    apiUrl.searchParams.append('dedupe', '1');

    const response = await fetch(apiUrl.toString());
    if (response.ok) {
      const { data, success, error } = locationAutocompleteDataSchema.safeParse(
        await response.json(),
      );

      if (success) {
        return data.map((autocomplete) => {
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
              countryCode: autocomplete.address?.country_code,
              neighbourhood: autocomplete.address?.neighbourhood,
              zipCode: autocomplete.address?.postcode,
              ...autocomplete.address,
            },
          };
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
        '[ERROR] Location autocomplete request failed with response: ',
        response,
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
}
