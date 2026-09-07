import { DataSource } from 'typeorm';

import { envTest } from '@/env.test';

export default new DataSource({
  type: 'postgres',
  host: envTest.DB_HOST,
  port: envTest.DB_PORT,
  username: envTest.DB_USERNAME,
  password: envTest.DB_PASSWORD,
  database: envTest.DB_DATABASE,
  entities: ['src/**/*.entity{.ts,.js}'],
  migrations: ['src/migrations/*{.ts,.js}'],
});
