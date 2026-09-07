import { config } from 'dotenv';
import { DataSource } from 'typeorm';

import { env } from '@/env';

config(); // loads .env

export default new DataSource({
  type: 'postgres',
  host: env.DB_HOST,
  port: env.DB_PORT || 3000,
  username: env.DB_USERNAME,
  password: env.DB_PASSWORD,
  database: env.DB_DATABASE,
  entities: ['src/**/*.entity{.ts,.js}'],
  migrations: ['src/migrations/*{.ts,.js}'],
});
