import { Controller, Get, UseGuards, Req } from '@nestjs/common';
import { CompanyService } from './company.service';
import { CompanyGuard } from './guards/company.guard';
import { CompanyId } from './decorators/company-id.decorator';
import type { ExtendedRequest } from 'src/core/interface/extended-request.interface';
import { AuthenticatedGuard } from 'src/core/auth/guards/authenticated.guard';
import { SessionUser } from 'src/core/interface/session-user.interface';

@Controller('company')
@UseGuards(AuthenticatedGuard)
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @Get()
  async findAll(@Req() req: ExtendedRequest) {
    const user = req.user as SessionUser;
    const companies = await this.companyService.findAll(user.id);
    return {
      message: 'Companies fetched successfully',
      data: companies,
    };
  }

  @Get('current')
  @UseGuards(CompanyGuard)
  async getCurrentCompany(@CompanyId() companyId: string) {
    const company = await this.companyService.findOne(companyId);
    return {
      message: 'Company fetched successfully',
      data: company,
    };
  }

  @Get('members')
  @UseGuards(CompanyGuard)
  async getCompanyMembers(@CompanyId() companyId: string) {
    const company = await this.companyService.findOne(companyId);
    return {
      message: 'Company members fetched successfully',
      data: company?.members || [],
    };
  }
}
