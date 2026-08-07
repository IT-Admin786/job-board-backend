import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';
import { ObjectLiteral, SelectQueryBuilder } from 'typeorm';

import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from '@/shared/constants';

export function getOptionalDecorators(
  example?: string,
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
