import { Module } from '@nestjs/common';
import { CoreModule } from './core/core.module';
import { UserModule } from './modules/user/user.module';
import { OnboardingModule } from './modules/onboarding/onboarding.module';
import { CompanyModule } from './modules/company/company.module';
import { WorkspaceModule } from './modules/workspace/workspace.module';

@Module({
  imports: [CoreModule, UserModule, OnboardingModule, CompanyModule, WorkspaceModule],
})
export class AppModule {}
