import { IoAdapter } from '@nestjs/platform-socket.io';
import type { INestApplication } from '@nestjs/common';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient, type RedisClientType } from 'redis';
import type { Server, ServerOptions } from 'socket.io';

type AdapterConstructor = (nsp: any) => any;

/**
 * Redis-based Socket.IO adapter so all PM2 cluster workers share events/rooms.
 *
 * Enable by setting either:
 *  - SOCKETIO_REDIS_URL=redis://127.0.0.1:6379
 *  - or REDIS_URL=redis://127.0.0.1:6379
 */
export class RedisIoAdapter extends IoAdapter {
  private pubClient?: RedisClientType;
  private subClient?: RedisClientType;
  // NOTE: We cast the redis-adapter return type to Socket.IO's AdapterConstructor.
  // This avoids TS incompatibilities when multiple socket.io-adapter versions are present
  // (a common issue with private fields like `encoder`). Runtime behavior is unaffected.
  private adapterConstructor?: AdapterConstructor;

  constructor(app: INestApplication) {
    super(app);
  }

  /**
   * Connect to Redis and prepare adapter.
   */
  async connectToRedis(redisUrl: string): Promise<void> {
    this.pubClient = createClient({ url: redisUrl });
    this.subClient = this.pubClient.duplicate();

    // Bubble redis errors to logs (do not throw here; connect will throw if it fails).
    this.pubClient.on('error', (err) => {
      // eslint-disable-next-line no-console
      console.error('[socket.io][redis] pubClient error:', err);
    });
    this.subClient.on('error', (err) => {
      // eslint-disable-next-line no-console
      console.error('[socket.io][redis] subClient error:', err);
    });

    await Promise.all([this.pubClient.connect(), this.subClient.connect()]);
    this.adapterConstructor = createAdapter(
      this.pubClient,
      this.subClient,
    ) as unknown as AdapterConstructor;
  }

  /**
   * Nest uses this to create the Socket.IO server.
   */
  createIOServer(port: number, options?: ServerOptions): Server {
    const server = super.createIOServer(port, options) as Server;

    if (this.adapterConstructor) {
      server.adapter(this.adapterConstructor);
    }

    return server;
  }

  /**
   * Gracefully close Redis connections.
   */
  async close(): Promise<void> {
    try {
      await Promise.all([
        this.subClient?.quit().catch(() => undefined),
        this.pubClient?.quit().catch(() => undefined),
      ]);
    } finally {
      this.subClient = undefined;
      this.pubClient = undefined;
      this.adapterConstructor = undefined;
    }
  }
}
