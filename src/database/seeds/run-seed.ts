// Pre-load faker once, before typeorm-extension concurrently requires it
// from multiple seeder factory files (avoids a require(esm) race condition).
import '@faker-js/faker';

import { env } from 'process';
import { runSeeders } from 'typeorm-extension';

import dataSource from '@/config/typeorm.config';

async function main() {
  console.log('[INFO] Initializing database...');

  await dataSource.initialize();

  console.log('[INFO] Database initialized');

  if (env.NODE_ENV === 'production') {
    console.log('[ERROR] Seeding is disabled in production');
    return;
  }

  console.log('[INFO] Seeding...');

  await runSeeders(dataSource, {
    seeds: ['src/database/seeds/*.seeder.ts'],
    factories: ['src/database/factories/*.factory.ts'],
  });

  console.log('[INFO] Seeding complete');

  await dataSource.destroy();
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
