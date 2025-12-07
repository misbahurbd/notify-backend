import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/core/prisma/prisma.service';
import { OnboardingDto } from './dto/onboarding.dto';
import { CompanyService } from '../company/company.service';
import { CreateCompanyDto } from '../company/dto/create-company.dto';
import { CompanyRole, OnboardingStatus } from 'src/generated/prisma/enums';

@Injectable()
export class OnboardingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly companyService: CompanyService,
  ) {}

  async getOnboardingStatus(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      status: user.onboardingStatus,
      completedAt: user.onboardingCompletedAt,
    };
  }

  async completeOnboarding(userId: string, onboardingDto: OnboardingDto) {
    const result = await this.prisma.$transaction(async (tx) => {
      const companyData: CreateCompanyDto = {
        name: onboardingDto.companyName,
        email: onboardingDto.companyEmail,
        address: onboardingDto.companyAddress,
        city: onboardingDto.companyCity,
        state: onboardingDto.companyState,
        zipCode: onboardingDto.companyZipCode,
        country: onboardingDto.companyCountry,
      };

      const company = await this.companyService.createCompany(userId, companyData, tx);

      const companyMembership = await this.companyService.createCompanyMembership(
        userId,
        company.id,
        CompanyRole.ADMIN,
        tx,
      );

      await tx.user.update({
        where: { id: userId },
        data: {
          onboardingStatus: OnboardingStatus.COMPLETED,
          onboardingCompletedAt: new Date(),
        },
      });

      return {
        company,
        companyMembership,
      };
    });

    return result;
  }
}
