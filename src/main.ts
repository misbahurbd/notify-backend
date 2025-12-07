import { NestFactory } from '@nestjs/core';
import session from 'express-session';
import passport from 'passport';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import { EnvVariables } from './core/config/env.validator';
import { Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { RedisService } from './core/redis/redis.service';
import { RedisStore } from 'connect-redis';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger(bootstrap.name);

  const configService = app.get<ConfigService<EnvVariables>>(ConfigService);

  // Configure session
  const redisService = app.get(RedisService);
  const redisClient = redisService.getClient();

  const sessionSecret = configService.getOrThrow<string>('SESSION_SECRET');
  const sessionTtl = configService.getOrThrow<number>('SESSION_TTL');
  const sessionName = configService.getOrThrow<string>('SESSION_NAME');
  const sessionRolling = configService.get<boolean>('SESSION_ROLLING', false);
  const sessionCookiePartitioned = configService.get<boolean>('SESSION_COOKIE_PARTITIONED', false);
  const sessionCookieDomain = configService.get<string>('SESSION_COOKIE_DOMAIN');
  const isProduction = configService.get<string>('NODE_ENV') === 'production';

  app.use(
    session({
      genid: () => randomUUID(),
      store: new RedisStore({ client: redisClient, prefix: 'notify-auth:', ttl: sessionTtl }),
      name: sessionName,
      secret: sessionSecret,
      resave: false,
      saveUninitialized: false,
      rolling: sessionRolling,
      proxy: isProduction,
      cookie: {
        secure: isProduction,
        httpOnly: true,
        maxAge: sessionTtl * 1000,
        sameSite: isProduction ? 'strict' : 'lax',
        path: '/',
        ...(sessionCookieDomain ? { domain: sessionCookieDomain } : {}),
        ...(sessionCookiePartitioned ? { partitioned: true as const } : {}),
      },
    }),
  );

  app.use(passport.initialize());
  app.use(passport.session());

  const port = configService.getOrThrow<number>('PORT');
  await app.listen(port);
  logger.log(`Server is running on port ${port}`);
}
void bootstrap();
