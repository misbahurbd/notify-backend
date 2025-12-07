import * as argon2 from 'argon2';
import { ConfigService } from '@nestjs/config';
import { EnvVariables } from '../config/env.validator';

export class Argon2Util {
  static getConfig(configService: ConfigService<EnvVariables>): {
    type: typeof argon2.argon2id;
    memoryCost: number;
    timeCost: number;
    parallelism: number;
  } {
    return {
      type: argon2.argon2id,
      memoryCost: configService.getOrThrow<number>('ARGON2_MEMORY_COST'),
      timeCost: configService.getOrThrow<number>('ARGON2_TIME_COST'),
      parallelism: configService.getOrThrow<number>('ARGON2_PARALLELISM'),
    };
  }

  static async hashPassword(
    password: string,
    configService: ConfigService<EnvVariables>,
  ): Promise<string> {
    const config = this.getConfig(configService);
    return await argon2.hash(password, config);
  }

  static async verifyPassword(
    password: string,
    hash: string,
  ): Promise<boolean> {
    return await argon2.verify(hash, password);
  }
}
