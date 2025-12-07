import { ConflictException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from 'src/core/prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { Argon2Util } from 'src/core/utils/argon2.util';
import { ConfigService } from '@nestjs/config';
import { EnvVariables } from 'src/core/config/env.validator';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService<EnvVariables>,
  ) {}

  async getUserByEmail(email: string) {
    return await this.prisma.user.findUnique({
      where: { email },
    });
  }

  async getUserById(id: string) {
    return await this.prisma.user.findUnique({
      where: { id },
    });
  }

  async createUser(createUserDto: CreateUserDto) {
    const { name, email, phone, password } = createUserDto;

    const isUserExists = await this.prisma.user.findUnique({
      where: {
        email,
      },
    });

    if (isUserExists) {
      throw new ConflictException('User with this email already exists');
    }

    const hashedPassword = await Argon2Util.hashPassword(password, this.configService);

    const user = await this.prisma.user.create({
      data: {
        name,
        email,
        phone,
        password: hashedPassword,
      },
      omit: {
        password: true,
      },
    });

    return user;
  }

  async updateUser(userId: string, updateUserDto: UpdateUserDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: updateUserDto,
    });
    return user;
  }

  async validateUser(email: string, password: string) {
    const user = await this.getUserByEmail(email);

    if (!user || !user.isActive || user.isDeleted) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await Argon2Util.verifyPassword(password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return user;
  }
}
