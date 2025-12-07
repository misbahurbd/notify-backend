import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { SessionUser } from './serializers/session.serializer';
import { Request } from 'express';
import type { ExtendedRequest } from '../interface/extended-request.interface';
import { LoginDto } from './dto/login.dto';
import { LocalGuard } from './guards/local.guard';
import { AuthenticatedGuard } from './guards/authenticated.guard';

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

    return {
      message: 'User registered successfully',
      data: user,
    };
  }

  @Post('login')
  @UseGuards(LocalGuard)
  async login(@Req() req: ExtendedRequest, @Body() loginDto: LoginDto) {
    void loginDto;
    const user = req.user as SessionUser;
    await this.authService.loginWithSession(req, user);

    return {
      message: 'User logged in successfully',
      data: user,
    };
  }

  @Get('me')
  @UseGuards(AuthenticatedGuard)
  me(@Req() req: ExtendedRequest) {
    const user = req.user as SessionUser;
    return {
      message: 'User authenticated successfully',
      data: user,
    };
  }

  @Post('logout')
  @UseGuards(AuthenticatedGuard)
  async logout(@Req() req: ExtendedRequest) {
    await this.authService.logoutFromSession(req);

    return {
      message: 'User logged out successfully',
      data: null,
    };
  }
}
