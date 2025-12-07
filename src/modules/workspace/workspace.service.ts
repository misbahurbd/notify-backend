import { Injectable } from '@nestjs/common';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { PrismaService } from 'src/core/prisma/prisma.service';

@Injectable()
export class WorkspaceService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, companyId: string, createWorkspaceDto: CreateWorkspaceDto) {
    return await this.prisma.workspace.create({
      data: {
        ...createWorkspaceDto,
        companyId,
        createdById: userId,
      },
    });
  }

  async findAll(companyId: string) {
    return await this.prisma.workspace.findMany({
      where: {
        companyId,
      },
    });
  }

  async findOne(workspaceId: string) {
    return await this.prisma.workspace.findUnique({
      where: {
        id: workspaceId,
      },
      include: {
        company: {
          select: {
            id: true,
            name: true,
          },
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        notes: true,
      },
    });
  }
}
