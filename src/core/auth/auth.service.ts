import { Injectable, InternalServerErrorException, UnauthorizedException } from '@nestjs/common';
import { UserService } from 'src/modules/user/user.service';
import { RegisterDto } from './dto/register.dto';
import { SerializedUser, SessionUser } from './serializers/session.serializer';
import { Request } from 'express';

@Injectable()
export class AuthService {
  constructor(private readonly userService: UserService) {}

  async register(registerDto: RegisterDto) {
    return this.userService.createUser(registerDto);
  }

  async validateUser(email: string, password: string): Promise<SessionUser> {
    const user = await this.userService.validateUser(email, password);

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      onboardingStatus: user.onboardingStatus,
    };
  }

  async deserializeUser(payload: SerializedUser): Promise<SessionUser> {
    const user = await this.userService.getUserById(payload.id);

    if (!user) {
      throw new UnauthorizedException('Invalid user');
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      onboardingStatus: user.onboardingStatus,
    };
  }

  async loginWithSession(
    req: Request & {
      session: { regenerate: (cb: (err?: Error) => void) => void };
      login: (user: SessionUser, done: (err?: Error) => void) => void;
    },
    user: SessionUser,
  ): Promise<SessionUser> {
    return new Promise<SessionUser>((resolve, reject) => {
      req.session.regenerate((regenErr: Error | null) => {
        if (regenErr) {
          reject(new InternalServerErrorException('Failed to regenerate session'));
        }

        req.logIn(user, (loginErr: Error | null) => {
          if (loginErr) {
            reject(new InternalServerErrorException('Failed to login user'));
          }

          resolve(user);
        });
      });
    });
  }

  async logoutFromSession(
    req: Request & {
      logout: (cb: (err: Error | null) => void) => void;
      session: { destroy: (cb: (err: Error | null) => void) => void };
    },
  ): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      req.logout((logoutErr: Error | null) => {
        if (logoutErr) {
          reject(new InternalServerErrorException('Failed to logout user'));
          return;
        }

        req.session.destroy((destroyErr: Error | null) => {
          if (destroyErr) {
            reject(new InternalServerErrorException('Failed to destroy session'));
            return;
          }

          resolve();
        });
      });
    });
  }
}
