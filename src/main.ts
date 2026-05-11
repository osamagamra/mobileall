import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';
import { WinstonModule } from 'nest-winston';
import { transports, format } from 'winston';
import 'winston-daily-rotate-file';
import * as compression from 'compression';
import * as bodyParser from 'body-parser';
import { RedisIoAdapter } from './common/adapters/redis-io.adapter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: WinstonModule.createLogger({
      transports: [
        // file on daily rotation (error only)
        new transports.DailyRotateFile({
          // %DATE will be replaced by the current date
          filename: `./src/logs/%DATE%-error.log`,
          level: 'error',
          format: format.combine(format.timestamp(), format.json()),
          datePattern: 'YYYY-MM-DD',
          zippedArchive: true,
          maxFiles: '30d', // will keep log until they are older than 30 days
        }),
        // same for all levels
        new transports.DailyRotateFile({
          filename: `./src/logs/%DATE%-usersRequest.log`,
          format: format.combine(
            format.timestamp(),
            format((info) => {
              if (info.level === 'warn') return info; // Only allow warn
              return false; // Reject error
            })(),
            format.json(),
          ),
          datePattern: 'YYYY-MM-DD',
          level: 'warn',
          zippedArchive: true,
          maxFiles: '30d',
        }),

        new transports.DailyRotateFile({
          filename: `./src/logs/%DATE%-info.log`,
          format: format.combine(
            format.printf((info) => {
              return `${info.message}`;
            }),
          ),
          datePattern: 'YYYY-MM-DD',
          level: 'verbose',
          zippedArchive: true,
          maxFiles: '30d',
        }),

        //ower console
        new transports.Console({
          format: format.combine(
            format.cli(),
            format.splat(),
            format.timestamp(),
          ),
        }),
      ],
    }),
  });
  app.enableCors({
    allowedHeaders: [
      'content-type',
      'Authorization',
      'userId',
      'x-kanban-token',
      'x-requested-with',
    ],
    origin: '*',
    credentials: true,
  });
  // Use the compression middleware
  app.use(compression());
  app.use(bodyParser.json({ limit: '1000mb' }));
  app.use(bodyParser.urlencoded({ limit: '1000mb', extended: true }));

  // In PM2 cluster mode, multiple workers serve Socket.IO.
  // When a Redis URL is provided, we enable the Redis adapter so events
  // broadcasted from one worker are delivered to clients connected to other workers.
  const redisUrl = process.env.SOCKETIO_REDIS_URL || process.env.REDIS_URL;
  if (redisUrl) {
    const redisRequired =
      String(process.env.SOCKETIO_REDIS_REQUIRED || '').toLowerCase() ===
        'true' || process.env.SOCKETIO_REDIS_REQUIRED === '1';
    try {
      const redisIoAdapter = new RedisIoAdapter(app);
      await redisIoAdapter.connectToRedis(redisUrl);
      app.useWebSocketAdapter(redisIoAdapter);
    } catch (err) {
      if (redisRequired) throw err;
      // If Redis is down/misconfigured, we fall back to the default in-memory adapter.
      // This keeps the API up, but Socket.IO broadcasts will be limited to the local worker.
      // eslint-disable-next-line no-console
      console.warn(
        '[socket.io] Redis adapter disabled (connection failed).',
        err,
      );
    }
  }

  app.enableShutdownHooks();
  const port = Number.parseInt(process.env.PORT || '3000', 10);
  await app.listen(port, '0.0.0.0');
  Logger.log(`Application is running on: ${await app.getUrl()}`);
}
bootstrap();
