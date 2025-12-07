import { BadRequestException, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { Body } from '@nestjs/common';
import { OnboardingService } from './onboarding.service';
import { AuthenticatedGuard } from 'src/core/auth/guards/authenticated.guard';
import type { ExtendedRequest } from 'src/core/interface/extended-request.interface';
import { SessionUser } from 'src/core/interface/session-user.interface';
import { OnboardingDto } from './dto/onboarding.dto';
import { OnboardingStatus } from 'src/generated/prisma/enums';

@Controller('onboarding')
export class OnboardingController {
  constructor(private readonly onboardingService: OnboardingService) {}

  @Get('status')
  @UseGuards(AuthenticatedGuard)
  async getOnboardingStatus(@Req() req: ExtendedRequest) {
    const user = req.user as SessionUser;
    const result = await this.onboardingService.getOnboardingStatus(user.id);
    return {
      message: 'Onboarding status fetched successfully',
      data: result,
    };
  }

  @Post('')
  @UseGuards(AuthenticatedGuard)
  async completeOnboarding(@Req() req: ExtendedRequest, @Body() onboardingDto: OnboardingDto) {
    const user = req.user as SessionUser;
    const onboardingStatus = await this.onboardingService.getOnboardingStatus(user.id);

    if (onboardingStatus.status === OnboardingStatus.COMPLETED) {
      throw new BadRequestException('You have already completed the onboarding process');
    }

    await this.onboardingService.completeOnboarding(user.id, onboardingDto);
    return {
      message: 'Onboarding completed successfully',
      data: null,
    };
  }
}
