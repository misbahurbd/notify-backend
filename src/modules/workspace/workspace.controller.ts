import { Controller, Post, Get, Body, UseGuards, Req, Param, NotFoundException } from '@nestjs/common';
import { WorkspaceService } from './workspace.service';
import { CompanyGuard } from '../company/guards/company.guard';
import { CompanyId } from '../company/decorators/company-id.decorator';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import type { ExtendedRequest } from 'src/core/interface/extended-request.interface';
import { AuthenticatedGuard } from 'src/core/auth/guards/authenticated.guard';
import { SessionUser } from 'src/core/interface/session-user.interface';

@Controller('workspace')
@UseGuards(AuthenticatedGuard)
export class WorkspaceController {
  constructor(private readonly workspaceService: WorkspaceService) {}

  @Post()
  @UseGuards(CompanyGuard)
  async createWorkspace(
    @Req() req: ExtendedRequest,
    @CompanyId() companyId: string,
    @Body() createWorkspaceDto: CreateWorkspaceDto,
  ) {
    const user = req.user as SessionUser;
    const workspace = await this.workspaceService.create(user.id, companyId, createWorkspaceDto);

    return {
      message: 'Workspace created successfully',
      data: workspace,
    };
  }

  @Get()
  @UseGuards(CompanyGuard)
  async findAll(@CompanyId() companyId: string) {
    const workspaces = await this.workspaceService.findAll(companyId);
    return {
      message: 'Workspaces fetched successfully',
      data: workspaces,
    };
  }

  @Get(':workspaceId')
  @UseGuards(CompanyGuard)
  async findOne(@CompanyId() companyId: string, @Param('workspaceId') workspaceId: string) {
    const workspace = await this.workspaceService.findOne(workspaceId);

    if (!workspace || workspace.company?.id !== companyId) {
      throw new NotFoundException('Workspace not found or does not belong to this company');
    }

    return {
      message: 'Workspace fetched successfully',
      data: workspace,
    };
  }
}
