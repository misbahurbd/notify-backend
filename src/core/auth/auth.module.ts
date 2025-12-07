import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UserModule } from 'src/modules/user/user.module';
import { PassportModule } from '@nestjs/passport';
import { LocalStrategy } from './strategies/local.strategy';
import { LocalGuard } from './guards/local.guard';
import { SessionSerializer } from './serializers/session.serializer';
import { AuthenticatedGuard } from './guards/authenticated.guard';

@Module({
  imports: [PassportModule.register({ session: true }), UserModule],
  controllers: [AuthController],
  providers: [AuthService, LocalStrategy, LocalGuard, SessionSerializer, AuthenticatedGuard],
})
export class AuthModule {}
