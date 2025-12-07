import { DynamicModule, Global, InjectionToken, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PrismaService } from './prisma.service';
import { EnvVariables } from '../config/env.validator';

@Global()
@Module({})
export class PrismaModule {
  static forRoot(): DynamicModule {
    return {
      module: PrismaModule,
      imports: [ConfigModule],
      providers: [
        {
          provide: PrismaService,
          useFactory: (configService: ConfigService<EnvVariables>) =>
            new PrismaService(configService),
          inject: [ConfigService],
        },
      ],
      exports: [PrismaService],
    };
  }

  static forRootAsync(options?: {
    useFactory?: (...args: unknown[]) => Promise<PrismaService> | PrismaService;
    inject?: InjectionToken[];
  }): DynamicModule {
    return {
      module: PrismaModule,
      imports: [ConfigModule],
      providers: [
        {
          provide: PrismaService,
          useFactory:
            options?.useFactory ||
            ((configService: ConfigService<EnvVariables>) =>
              new PrismaService(configService)),
          inject: options?.inject || [ConfigService],
        },
      ],
      exports: [PrismaService],
    };
  }
}
