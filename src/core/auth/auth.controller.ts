import { Body, Controller, Post, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { SessionUser } from './serializers/session.serializer';
import { Request } from 'express';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(
    @Req()
    req: Request & {
      session: { regenerate: (cb: (err?: Error) => void) => void };
      login: (user: SessionUser, done: (err?: Error) => void) => void;
    },
    @Body() registerDto: RegisterDto,
  ) {
    const user = await this.authService.register(registerDto);

    await this.authService.loginWithSession(req, user);
  }
}
