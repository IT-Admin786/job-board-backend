import { ObjectLiteral, SelectQueryBuilder } from 'typeorm';

import { DEFAULT_PAGE_LIMIT } from '@/shared/constants';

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

  const limit = Math.max(reqLimit || DEFAULT_PAGE_LIMIT, 0);

  const entitiesToSkip = (page - 1) * limit;
  queryBuilder.skip(entitiesToSkip).take(limit);

  return queryBuilder;
}
