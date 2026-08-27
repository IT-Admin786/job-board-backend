import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';
import { Brackets, ObjectLiteral, SelectQueryBuilder } from 'typeorm';

import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from '@/shared/constants';
import { BaseAddressFilterRequestDto } from '@/shared/dto';

export function getOptionalDecorators<T = string>(
  example?: T,
  description?: string,
  optional?: boolean,
) {
  const decorators: PropertyDecorator[] = [];

  if (optional) {
    decorators.push(
      ApiPropertyOptional({
        description: description,
        example: example,
      }),
    );
    decorators.push(IsOptional());
  } else {
    decorators.push(
      ApiProperty({
        description: description,
        example: example,
      }),
    );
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
  const page = Math.max(reqPage || 0, 1);

  const limit = Math.min(
    Math.max(reqLimit || DEFAULT_PAGE_LIMIT, 0),
    MAX_PAGE_LIMIT,
  );

  const entitiesToSkip = (page - 1) * limit;
  queryBuilder.skip(entitiesToSkip).take(limit);

  return queryBuilder;
}

export function applyAddressFilters<Entity extends ObjectLiteral>(
  queryBuilder: SelectQueryBuilder<Entity>,
  alias: string,
  query: BaseAddressFilterRequestDto,
) {
  if (query.search) {
    const search = `%${query.search}%`;

    queryBuilder.andWhere(
      new Brackets((qb) => {
        qb.orWhere(`${alias}.label ILIKE :search`, {
          search,
        });

        qb.orWhere(`${alias}.addressLine1 ILIKE :search`, {
          search,
        });

        qb.orWhere(`${alias}.addressLine2 ILIKE :search`, {
          search,
        });
      }),
    );
  }

  if (query.cityId) {
    queryBuilder.andWhere(`${alias}.cityId = :cityId`, {
      cityId: query.cityId,
    });
  }

  if (query.stateId) {
    queryBuilder.andWhere(`${alias}.stateId = :stateId`, {
      stateId: query.stateId,
    });
  }

  if (query.countryId) {
    queryBuilder.andWhere(`${alias}.countryId = :countryId`, {
      countryId: query.countryId,
    });
  }

  if (query.zipCode) {
    queryBuilder.andWhere(`${alias}.zipCode = :zipCode`, {
      zipCode: query.zipCode,
    });
  }

  return queryBuilder;
}

export async function handleForeignKeyNotFound(
  callback: () => Promise<unknown>,
  message: string,
) {
  try {
    await callback();
  } catch (e) {
    if (e instanceof NotFoundException) {
      throw new BadRequestException(message);
    }
    throw e;
  }
}
