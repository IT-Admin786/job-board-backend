import { Provider, Type } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';

import databaseConfig from '@/config/database.config';

type TestingModuleProps = {
  imports?: Type[];
  entities?: Type<object>[];
  providers?: Provider[];
  controllers?: Type[];
};

export async function createTestingModule({
  imports,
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

      ...(imports || []),
    ],
    controllers,
    providers,
  }).compile();
}
