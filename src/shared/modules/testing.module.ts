import { Test } from '@nestjs/testing';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Provider, Type } from '@nestjs/common';

import databaseConfig from '@/config/database.config';

type TestingModuleProps = {
  entities?: Type<object>[];
  providers?: Provider[];
  controllers?: Type[];
};

export async function createTestingModule({
  entities,
  providers,
  controllers,
}: TestingModuleProps) {
  return Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({
        envFilePath: '.env.test.local',
        isGlobal: true,
        load: [databaseConfig],
      }),

      TypeOrmModule.forRootAsync({
        name: 'postgres',
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          type: 'postgres',
          host: config.get<string>('database.host'),
          port: config.get<number>('database.port'),
          username: config.get<string>('database.username'),
          password: config.get<string>('database.password'),
          database: config.get<string>('database.database'),
          entities: [__dirname + '/../../**/*.entity{.ts,.js}'],
        }),
      }),

      TypeOrmModule.forFeature(entities, 'postgres'),
    ],
    controllers,
    providers,
  }).compile();
}
