import { randomUUID } from 'node:crypto';
import { join, resolve } from 'node:path';
import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';

import { env } from '@/env';
import { HEALTH_PATH, METRICS_PATH } from '@/shared/constants';
import { isDev } from '@/shared/utils';

const logDirectory = resolve(env.LOG_DIR);

// Health probes and Prometheus scrapes run every few seconds; logging each
// one would bury real traffic.
const unloggedPathPrefixes = [
  `/api/${env.API_VERSION}/${HEALTH_PATH}`,
  `/${METRICS_PATH}`,
];

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        name: env.SERVICE_NAME,

        // Don't log request bodies by default. Skip health probes and
        // metrics scrapes.
        autoLogging: {
          ignore: (req) =>
            unloggedPathPrefixes.some((prefix) => req.url?.startsWith(prefix)),
        },

        level: env.LOG_LEVEL,

        transport: {
          targets: [
            // All logs go into this file.
            {
              target: 'pino-roll',
              level: env.LOG_LEVEL,
              options: {
                file: join(logDirectory, 'application'),
                frequency: 'daily',
                dateFormat: 'yyyy-MM-dd',
                extension: '.log',
                size: '100m',
                mkdir: true,
                limit: {
                  count: 30,
                },
              },
            },

            // Error and fatal logs also go into this file.
            {
              target: 'pino-roll',
              level: 'error',
              options: {
                file: join(logDirectory, 'errors'),
                frequency: 'daily',
                dateFormat: 'yyyy-MM-dd',
                extension: '.log',
                size: '100m',
                mkdir: true,
                limit: {
                  count: 30,
                },
              },
            },

            // Pretty output only in development.
            ...(isDev()
              ? [
                  {
                    target: 'pino-pretty',
                    options: {
                      colorize: true,
                      singleLine: true,
                      translateTime: 'SYS:standard',
                    },
                  },
                ]
              : []),
          ],
        },

        // Don't expose sensitive headers.
        redact: {
          paths: [
            'req.headers.authorization',
            'req.headers.cookie',
            'res.headers["set-cookie"]',
            'password',
            'accessToken',
            'refreshToken',
          ],
          censor: '[REDACTED]',
        },

        customProps: (req) => ({
          service: env.SERVICE_NAME,
          requestId: req.id,
        }),

        genReqId: (_, res) => {
          const requestId = randomUUID();

          res.setHeader('x-correlation-id', requestId);

          return requestId;
        },
      },
    }),
  ],
  exports: [LoggerModule],
})
export class LoggingModule {}
