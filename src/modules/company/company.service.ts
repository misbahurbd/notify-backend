import { Injectable } from '@nestjs/common';
import { CreateCompanyDto } from './dto/create-company.dto';
import { PrismaService } from 'src/core/prisma/prisma.service';
import { CompanyRole, PrismaClient } from 'src/generated/prisma/client';

type TransactionClient = Parameters<Parameters<PrismaClient['$transaction']>[0]>[0];

@Injectable()
export class CompanyService {
  constructor(private readonly prisma: PrismaService) {}

  async createCompany(userId: string, createCompanyDto: CreateCompanyDto, tx?: TransactionClient) {
    if (!tx) {
      return await this.prisma.$transaction(async (tx) => {
        return await this.createCompanyWithClient(userId, createCompanyDto, tx);
      });
    }

    const company = await this.createCompanyWithClient(userId, createCompanyDto, tx);
    return company;
  }

  async createCompanyWithClient(userId: string, createCompanyDto: CreateCompanyDto, tx: TransactionClient) {
    const company = await tx.company.create({
      data: {
        ...createCompanyDto,
        createdById: userId,
      },
    });

    return company;
  }

  async createCompanyMembership(userId: string, companyId: string, role: CompanyRole, tx?: TransactionClient) {
    if (!tx) {
      return await this.prisma.$transaction(async (tx) => {
        return await this.createMembershipWithClient(userId, companyId, role, tx);
      });
    }

    return await this.createMembershipWithClient(userId, companyId, role, tx);
  }

  async createMembershipWithClient(userId: string, companyId: string, role: CompanyRole, tx: TransactionClient) {
    return await tx.companyMembership.create({
      data: {
        userId: userId,
        companyId: companyId,
        role,
      },
    });
  }

  async getUserMembership(userId: string, companyId: string) {
    return await this.prisma.companyMembership.findUnique({
      where: {
        userId_companyId: {
          userId,
          companyId,
        },
      },
      include: {
        company: {
          select: {
            id: true,
            name: true,
            isActive: true,
            isDeleted: true,
          },
        },
      },
    });
  }

  async checkUserHasRole(userId: string, companyId: string, roles: CompanyRole[]): Promise<boolean> {
    const membership = await this.getUserMembership(userId, companyId);
    if (!membership) {
      return false;
    }
    return roles.includes(membership.role);
  }

  async findOne(companyId: string) {
    return await this.prisma.company.findUnique({
      where: {
        id: companyId,
      },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        _count: {
          select: {
            workspaces: true,
            members: true,
          },
        },
      },
    });
  }

  async findAll(userId: string) {
    const memberships = await this.prisma.companyMembership.findMany({
      where: {
        userId,
      },
      include: {
        company: {
          select: {
            id: true,
            name: true,
            description: true,
            email: true,
            isActive: true,
            createdAt: true,
          },
        },
      },
    });

    return memberships.map((membership) => {
      return {
        ...membership.company,
        role: membership.role,
      };
    });
  }
}
