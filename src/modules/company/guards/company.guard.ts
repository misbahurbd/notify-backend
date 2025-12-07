import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { CompanyService } from '../company.service';
import { COMPANY_ROLES_KEY } from '../decorators/company-roles.decorator';
import { CompanyRole } from 'src/generated/prisma/enums';
import type { ExtendedRequest } from 'src/core/interface/extended-request.interface';
import { SessionUser } from 'src/core/auth/serializers/session.serializer';

@Injectable()
export class CompanyGuard implements CanActivate {
  constructor(
    private readonly companyService: CompanyService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<ExtendedRequest>();

    // Check if user is authenticated
    if (!request.isAuthenticated()) {
      throw new UnauthorizedException('Authentication required');
    }

    const user = request.user as SessionUser;
    if (!user) {
      throw new UnauthorizedException('User not found in session');
    }

    // Extract company ID from request
    const companyId = this.extractCompanyId(request);
    if (!companyId) {
      throw new ForbiddenException('Company ID is required');
    }

    // Check if user is a member of the company
    const membership = await this.companyService.getUserMembership(user.id, companyId);
    if (!membership) {
      throw new ForbiddenException('You are not a member of this company');
    }

    // Check if company is active and not deleted
    if (!membership.company.isActive || membership.company.isDeleted) {
      throw new ForbiddenException('Company is not active');
    }

    // Check role-based access if roles are specified
    const requiredRoles = this.reflector.get<CompanyRole[]>(COMPANY_ROLES_KEY, context.getHandler()) ||
                          this.reflector.get<CompanyRole[]>(COMPANY_ROLES_KEY, context.getClass());

    if (requiredRoles && requiredRoles.length > 0) {
      if (!requiredRoles.includes(membership.role)) {
        throw new ForbiddenException(
          `Access denied. Required roles: ${requiredRoles.join(', ')}. Your role: ${membership.role}`,
        );
      }
    }

    // Attach membership to request for use in controllers
    request.companyMembership = membership;

    return true;
  }

  private extractCompanyId(request: Request): string | null {
    // Try to get company-id from headers first (case-insensitive)
    const headerValue = request.headers?.['company-id'] || request.headers?.['x-company-id'];
    if (headerValue) {
      return typeof headerValue === 'string' ? headerValue : String(headerValue);
    }

    // Try params (e.g., /company/:companyId/...)
    if (request.params?.companyId) {
      return request.params.companyId;
    }

    // Try body (e.g., POST /company with { companyId: ... })
    if (request.body?.companyId) {
      return request.body.companyId;
    }

    // Try query (e.g., GET /company?companyId=...)
    if (request.query?.companyId) {
      return request.query.companyId as string;
    }

    // Try id in params (e.g., /company/:id)
    if (request.params?.id) {
      return request.params.id;
    }

    return null;
  }
}
