import { IsString, IsNotEmpty, IsPhoneNumber, IsOptional, IsEnum } from 'class-validator';
import { Transform } from 'class-transformer';
import { OnboardingStatus } from 'src/generated/prisma/enums';

export class UpdateUserDto {
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : undefined))
  name: string;

  @IsString()
  @IsPhoneNumber('BD')
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : undefined))
  phone?: string;

  @IsString()
  @IsEnum(OnboardingStatus)
  @IsOptional()
  onboardingStatus?: OnboardingStatus;
}
