import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisClientOptions, RedisClientType, createClient } from 'redis';
import { EnvVariables } from 'src/core/config/env.validator';

export interface ScopedRedisOperations {
  set(key: string, value: string, options?: { ttl?: number }): Promise<void>;
  get(key: string): Promise<string | null>;
  del(key: string): Promise<number>;
  exists(key: string): Promise<number>;
  expire(key: string, seconds: number): Promise<boolean>;
  ttl(key: string): Promise<number>;
  hSet(key: string, field: string, value: string): Promise<number>;
  hSetMultiple(key: string, values: Record<string, string>): Promise<number>;
  hGet(key: string, field: string): Promise<string | undefined>;
  hGetAll(key: string): Promise<Record<string, string>>;
  hDel(key: string, field: string): Promise<number>;
  sAdd(key: string, member: string): Promise<number>;
  sRem(key: string, member: string): Promise<number>;
  sIsMember(key: string, member: string): Promise<boolean>;
  zAdd(key: string, score: number, member: string): Promise<number>;
  zAddMultiple(
    key: string,
    members: Array<{ score: number; value: string }>,
  ): Promise<number>;
  zRange(key: string, start: number, stop: number): Promise<string[]>;
  zRem(key: string, member: string): Promise<number>;
}

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly redisClient: RedisClientType;

  constructor(private readonly configService: ConfigService<EnvVariables>) {
    const redisOptions = this.getRedisOptions();

    this.redisClient = createClient(redisOptions) as RedisClientType;

    this.setupEventHandlers(this.redisClient, 'Redis');
  }

  async onModuleInit() {
    try {
      await this.redisClient.connect();

      this.logger.log('Redis client connected successfully');
    } catch (error) {
      this.logger.error('Failed to connect to Redis', error);
      throw error;
    }
  }

  async onModuleDestroy() {
    try {
      if (this.redisClient && !this.redisClient.isOpen) {
        this.logger.log('Redis client already closed');
        return;
      }
      await this.redisClient.quit();
      this.logger.log('Redis client disconnected successfully');
    } catch (error) {
      this.logger.error('Error disconnecting from Redis', error);
    }
  }

  getClient(): RedisClientType {
    return this.redisClient;
  }

  scoped(namespace: string): ScopedRedisOperations {
    const prefix = `${namespace}:`;

    const prefixKey = (key: string): string => {
      return key.startsWith(prefix) ? key : `${prefix}${key}`;
    };

    return {
      set: async (key: string, value: string, options?: { ttl?: number }) => {
        const prefixedKey = prefixKey(key);
        if (options?.ttl) {
          await this.redisClient.setEx(prefixedKey, options.ttl, value);
        } else {
          await this.redisClient.set(prefixedKey, value);
        }
      },
      get: async (key: string) => {
        return await this.redisClient.get(prefixKey(key));
      },
      del: async (key: string) => {
        return await this.redisClient.del(prefixKey(key));
      },
      exists: async (key: string) => {
        return await this.redisClient.exists(prefixKey(key));
      },
      expire: async (key: string, seconds: number) => {
        const result = await this.redisClient.expire(prefixKey(key), seconds);
        return result === 1;
      },
      ttl: async (key: string) => {
        return await this.redisClient.ttl(prefixKey(key));
      },
      hSet: async (key: string, field: string, value: string) => {
        return await this.redisClient.hSet(prefixKey(key), field, value);
      },
      hSetMultiple: async (key: string, values: Record<string, string>) => {
        return await this.redisClient.hSet(prefixKey(key), values);
      },
      hGet: async (key: string, field: string) => {
        const result = await this.redisClient.hGet(prefixKey(key), field);
        return result ?? undefined;
      },
      hGetAll: async (key: string) => {
        return await this.redisClient.hGetAll(prefixKey(key));
      },
      hDel: async (key: string, field: string) => {
        return await this.redisClient.hDel(prefixKey(key), field);
      },
      sAdd: async (key: string, member: string) => {
        return await this.redisClient.sAdd(prefixKey(key), member);
      },
      sRem: async (key: string, member: string) => {
        return await this.redisClient.sRem(prefixKey(key), member);
      },
      sIsMember: async (key: string, member: string) => {
        const result = await this.redisClient.sIsMember(prefixKey(key), member);
        return result === 1;
      },
      zAdd: async (key: string, score: number, member: string) => {
        return await this.redisClient.zAdd(prefixKey(key), [
          { score, value: member },
        ]);
      },
      zAddMultiple: async (
        key: string,
        members: Array<{ score: number; value: string }>,
      ) => {
        return await this.redisClient.zAdd(prefixKey(key), members);
      },
      zRange: async (key: string, start: number, stop: number) => {
        return await this.redisClient.zRange(prefixKey(key), start, stop);
      },
      zRem: async (key: string, member: string) => {
        return await this.redisClient.zRem(prefixKey(key), member);
      },
    };
  }

  private getRedisOptions(): RedisClientOptions {
    const isProduction =
      this.configService.get<string>('NODE_ENV') === 'production';
    const redisUrl = this.configService.get<string>('REDIS_URL');
    const redisHost = this.configService.get<string>('REDIS_HOST');
    const redisPort = this.configService.get<number>('REDIS_PORT', 6379);
    const redisPassword = this.configService.get<string>('REDIS_PASSWORD');
    const redisDb = this.configService.get<number>('REDIS_DB', 0);
    const redisTls = this.configService.get<boolean>('REDIS_TLS', false);

    const baseOptions: RedisClientOptions = {
      socket: {
        reconnectStrategy: this.getReconnectStrategy(),
        connectTimeout: 5000,
        keepAlive: true,
      },
    };

    if (redisTls) {
      baseOptions.socket = {
        ...baseOptions.socket,
        tls: true,
        rejectUnauthorized: isProduction,
      };
    } else {
      baseOptions.socket = {
        ...baseOptions.socket,
      };
    }

    if (redisUrl) {
      baseOptions.url = redisUrl;
    } else {
      baseOptions.socket = {
        ...baseOptions.socket,
        host: redisHost,
        port: redisPort,
      };
      baseOptions.password = redisPassword;
      baseOptions.database = redisDb;
    }

    return baseOptions;
  }

  private getReconnectStrategy() {
    return (retries: number): number | Error => {
      if (retries > 10) {
        this.logger.error('Redis connection failed after 10 retries');
        return new Error('Redis connection failed after 10 retries');
      }
      const delay = Math.min(retries * 30, 1000);
      return delay;
    };
  }

  private setupEventHandlers(
    client: RedisClientType,
    clientName: string,
  ): void {
    client.on('connect', () => {
      this.logger.log(`${clientName} connecting to Redis...`);
    });

    client.on('ready', () => {
      this.logger.log(`${clientName} connected and ready`);
    });

    client.on('error', (error: Error) => {
      this.logger.error(`${clientName} error:`, error.message);
    });

    client.on('end', () => {
      this.logger.log(`${clientName} connection ended`);
    });

    client.on('reconnecting', () => {
      this.logger.warn(`${clientName} reconnecting...`);
    });
  }
}
