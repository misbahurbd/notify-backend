import { SetMetadata } from '@nestjs/common';
import { CompanyRole } from 'src/generated/prisma/enums';

export const COMPANY_ROLES_KEY = 'company_roles';

export const CompanyRoles = (...roles: CompanyRole[]) => SetMetadata(COMPANY_ROLES_KEY, roles);
