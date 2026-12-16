import { BadRequestException, NotFoundException } from '@nestjs/common';
import {
  ApiProperty,
  ApiPropertyOptional,
  ApiPropertyOptions,
} from '@nestjs/swagger';
import { IsOptional } from 'class-validator';
import { format, isValid, parse, parseISO } from 'date-fns';
import { Brackets, ObjectLiteral, SelectQueryBuilder } from 'typeorm';

import { env } from '@/env';
import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from '@/shared/constants';
import {
  IsOptionalNonNullable,
  IsOptionalNullable,
} from '@/shared/decorators/swagger/validation';
import { BaseAddressFilterRequestDto } from '@/shared/dto';
import { CoordinatesDto } from '@/shared/dto/swagger';
import { BooleanStatusEnum, FieldOptions, PointType } from '@/shared/types';

export function getOptionalDecorators(
  optional?: FieldOptions['optional'],
  propertyOptions?: ApiPropertyOptions,
) {
  const decorators: PropertyDecorator[] = [];
  const isOptional = optional === true;
  const isNullable = propertyOptions?.nullable === true;
  const isNullish = isOptional && isNullable;

  if (isOptional) {
    decorators.push(ApiPropertyOptional(propertyOptions));
  } else {
    decorators.push(ApiProperty(propertyOptions));
  }

  if (isNullish) {
    decorators.push(IsOptional());
  } else if (isNullable) {
    decorators.push(IsOptionalNullable());
  } else if (isOptional) {
    decorators.push(IsOptionalNonNullable());
  }

  return decorators;
}

export function paginate<Entity extends ObjectLiteral>(
  queryBuilder: SelectQueryBuilder<Entity>,
  {
    reqPage,
    reqLimit,
  }: {
    reqPage?: number;
    reqLimit?: number;
  },
) {
  const page = Math.max(numberOrDefault(reqPage, 0), 1);

  const limit = Math.min(
    Math.max(numberOrDefault(reqLimit, DEFAULT_PAGE_LIMIT), 0),
    MAX_PAGE_LIMIT,
  );

  const entitiesToSkip = (page - 1) * limit;
  queryBuilder.skip(entitiesToSkip).take(limit);

  return queryBuilder;
}

// The fallback when value is missing, 0 or NaN: the cases where paginate()
// used `value || fallback` before.
function numberOrDefault(value: number | undefined, fallback: number) {
  return value === undefined || value === 0 || Number.isNaN(value)
    ? fallback
    : value;
}

export function applyBooleanQueryFilter<Entity extends ObjectLiteral>(
  queryBuilder: SelectQueryBuilder<Entity>,
  conditionForTrue: string,
  conditionForFalse: string,
  value?: BooleanStatusEnum,
) {
  if (value === BooleanStatusEnum.TRUE) {
    queryBuilder.andWhere(conditionForTrue);
  } else if (value === BooleanStatusEnum.FALSE) {
    queryBuilder.andWhere(conditionForFalse);
  }

  return queryBuilder;
}

type ApplyAddressFiltersOptions = {
  hasLabel?: boolean;
};

export function applyAddressFilters<Entity extends ObjectLiteral>(
  queryBuilder: SelectQueryBuilder<Entity>,
  alias: string,
  query: BaseAddressFilterRequestDto,
  options?: ApplyAddressFiltersOptions,
) {
  if (hasValue(query.search)) {
    const search = `%${query.search}%`;
    const { hasLabel = true } = options ?? {};

    queryBuilder.andWhere(
      new Brackets((qb) => {
        if (hasLabel) {
          qb.orWhere(`${alias}.label ILIKE :search`, {
            search,
          });
        }

        qb.orWhere(`${alias}.addressLine1 ILIKE :search`, {
          search,
        });

        qb.orWhere(`${alias}.addressLine2 ILIKE :search`, {
          search,
        });

        qb.orWhere(`${alias}.city ILIKE :search`, {
          search,
        });

        qb.orWhere(`${alias}.state ILIKE :search`, {
          search,
        });

        qb.orWhere(`${alias}.country ILIKE :search`, {
          search,
        });

        qb.orWhere(`${alias}.zipCode ILIKE :search`, {
          search,
        });
      }),
    );
  }
  if (query.coordinates != null) {
    getRadialWhereClause(
      queryBuilder,
      `${alias}.location`,
      query.coordinates,
      query.radialDistanceInMiles,
    );
  }

  if (hasValue(query.city)) {
    queryBuilder.andWhere(`${alias}.city ILIKE :city`, {
      city: query.city,
    });
  }

  if (hasValue(query.state)) {
    queryBuilder.andWhere(`${alias}.state ILIKE :state`, {
      state: query.state,
    });
  }

  if (hasValue(query.country)) {
    queryBuilder.andWhere(`${alias}.country ILIKE :country`, {
      country: query.country,
    });
  }

  if (hasValue(query.zipCode)) {
    queryBuilder.andWhere(`${alias}.zipCode = :zipCode`, {
      zipCode: query.zipCode,
    });
  }

  return queryBuilder;
}

export async function handleForeignKeyNotFound<T>(
  callback: () => Promise<T>,
  message: string,
): Promise<T> {
  try {
    return await callback();
  } catch (e) {
    if (e instanceof NotFoundException) {
      throw new BadRequestException(message);
    }
    throw e;
  }
}

export function getRadialWhereClause<Entity extends ObjectLiteral>(
  query: SelectQueryBuilder<Entity>,
  geoColumn: string,
  coordinates: CoordinatesDto,
  radialDistanceInMiles?: number,
) {
  const { longitude, latitude } = coordinates;

  query.andWhere(
    new Brackets((qb) =>
      qb.andWhere(
        `ST_DWithin(${geoColumn}::geography, ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography, :radius)`,
        {
          lng: longitude,
          lat: latitude,
          radius: milesToMeters(radialDistanceInMiles ?? 25),
        },
      ),
    ),
  );
}

export function milesToMeters(miles: number) {
  return miles * 1609.34;
}

export enum DateFormat {
  DATE = 'yyyy-MM-dd',
}

// Formats `date` (a Date, or a string the Date constructor can parse) as
// `dateFormat`, returning `fallback` instead of throwing when it's missing
// or not a valid date — for turning a nullable date value into a display/
// comparison key without an `isValid` check at every call site.
export function safeDateFormat(
  date: Date | string | null | undefined,
  dateFormat: DateFormat = DateFormat.DATE,
  fallback: string | null = null,
): string | null {
  if (date == null || date === '') {
    return fallback;
  }

  // parseISO (not `new Date()`) for a string input: it reads a date-only
  // string like "1990-01-15" as local midnight, matching how `format`
  // below renders in local time — `new Date()` reads the same string as
  // UTC midnight, which `format` could then render as the previous day.
  const value = typeof date === 'string' ? parseISO(date) : date;
  return isValid(value) ? format(value, dateFormat) : fallback;
}

// Parses `dateString` as `dateFormat`, returning null instead of throwing
// when it's missing or doesn't match that format.
export function safeDateParse(
  dateString: string | null | undefined,
  dateFormat: DateFormat = DateFormat.DATE,
): Date | null {
  if (!hasValue(dateString)) {
    return null;
  }

  const parsed = parse(dateString, dateFormat, new Date());
  return isValid(parsed) ? parsed : null;
}

export function getDistanceSelect<Entity extends ObjectLiteral>(
  query: SelectQueryBuilder<Entity>,
  geoColumn: string,
  coordinates: CoordinatesDto,
  alias: string = 'distance',
) {
  const { longitude, latitude } = coordinates;

  query.addSelect(
    `ST_Distance(${geoColumn}::geography, ST_SetSRID(ST_MakePoint(:destLongitude, :destLatitude), 4326)::geography)`,
    alias,
  );

  query.setParameters({ destLongitude: longitude, destLatitude: latitude });

  return alias;
}

// False for null, undefined and ''.
export function hasValue(value: string | null | undefined): value is string {
  return value != null && value !== '';
}

export function isString(value: unknown): value is string {
  return typeof value === 'string';
}

export function capitalizeWords(str: string, separator = ' ') {
  return str.split(separator).map(capitalize).join(separator);
}

// Joins name parts with a space, skipping missing or blank ones, so no stray
// spaces are left. Returns '' when every part is missing.
export function fullName(...names: (string | null | undefined)[]) {
  return names
    .map((name) => name?.trim())
    .filter(Boolean)
    .join(' ');
}

export function capitalize(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// addressLine1 -> address_line_1
export function toSnakeCase(str: string) {
  return str
    .replace(/([A-Z])/g, '_$1')
    .replace(/(\d+)/g, '_$1')
    .toLowerCase();
}

// address_line_1 -> addressLine1
export function toCamelCase(str: string) {
  return str.replace(/_([a-z0-9])/g, (_, char: string) => char.toUpperCase());
}

// Splits `items` into arrays of at most `size` items, e.g. to keep a bulk
// INSERT under Postgres's limit of 65,535 parameters.
export function chunk<Item>(items: Item[], size: number): Item[][] {
  const chunks: Item[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

export function createLocation(latitude?: number, longitude?: number) {
  if (latitude === undefined || longitude === undefined) {
    return null;
  }

  const location: PointType = {
    type: 'Point',
    coordinates: [longitude, latitude],
  };

  return location;
}

export const isDev = () => env.NODE_ENV === 'development';

export const debugLog = {
  // eslint-disable-next-line no-console -- development-only debug output
  info: (...args: unknown[]) => isDev() && console.log('[INFO]', ...args),
  warn: (...args: unknown[]) => isDev() && console.warn('[WARN]', ...args),
  error: (...args: unknown[]) => isDev() && console.error('[ERROR]', ...args),
};

// 0 -> A, 25 -> Z, 26 -> AA.
export function excelColumnLetter(column: number): string {
  const letter = String.fromCharCode(65 + (column % 26));
  return column < 26
    ? letter
    : excelColumnLetter(Math.floor(column / 26) - 1) + letter;
}
