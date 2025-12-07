# Company Module - Guard Usage

## CompanyGuard

The `CompanyGuard` provides role-based access control for company resources. It ensures that:
1. The user is authenticated
2. The user is a member of the specified company
3. The company is active and not deleted
4. The user has the required role (if specified)

## Usage Examples

### Basic Usage (Any Company Member)

```typescript
import { Controller, Get, UseGuards, Param } from '@nestjs/common';
import { CompanyGuard } from './guards/company.guard';
import { CompanyId } from './decorators';

@Controller('company')
export class CompanyController {
  @Get(':companyId')
  @UseGuards(CompanyGuard)
  async getCompany(@CompanyId() companyId: string) {
    // Any authenticated member of the company can access this
    // companyId is automatically extracted from params
  }
}
```

### Role-Based Access (Admin Only)

```typescript
import { Controller, Delete, UseGuards, Param } from '@nestjs/common';
import { CompanyGuard } from './guards/company.guard';
import { CompanyRoles } from './decorators';
import { CompanyRole } from 'src/generated/prisma/enums';

@Controller('company')
export class CompanyController {
  @Delete(':companyId')
  @UseGuards(CompanyGuard)
  @CompanyRoles(CompanyRole.ADMIN)
  async deleteCompany(@CompanyId() companyId: string) {
    // Only ADMIN role can access this endpoint
  }
}
```

### Multiple Roles

```typescript
@Get(':companyId/members')
@UseGuards(CompanyGuard)
@CompanyRoles(CompanyRole.ADMIN, CompanyRole.MEMBER)
async getMembers(@CompanyId() companyId: string) {
  // Both ADMIN and MEMBER roles can access this
}
```

### Accessing Company Membership in Controller

The guard automatically attaches the membership to the request:

```typescript
import type { ExtendedRequest } from 'src/core/interface/extended-request.interface';

@Get(':companyId/info')
@UseGuards(CompanyGuard)
async getCompanyInfo(@Req() req: ExtendedRequest) {
  const membership = req.companyMembership;
  // membership contains:
  // - id: membership ID
  // - userId: user ID
  // - companyId: company ID
  // - role: user's role in the company
  // - company: company details (id, name, isActive, isDeleted)
}
```

## Company ID Extraction

The guard automatically extracts the company ID from (in order of priority):
1. **Headers**: `company-id` or `x-company-id` (case-insensitive)
2. Route parameters: `:companyId` or `:id`
3. Request body: `{ companyId: "..." }`
4. Query parameters: `?companyId=...`

### Using Headers (Recommended)

```typescript
// Client sends: Header: company-id: "uuid-here"
@Get()
@UseGuards(CompanyGuard)
async getCompany(@CompanyId() companyId: string) {
  // companyId is extracted from headers
}
```

### Using Route Parameters

```typescript
@Get(':companyId')
@UseGuards(CompanyGuard)
async getCompany(@CompanyId() companyId: string) {
  // companyId is extracted from params.companyId
}
```

### Using the Decorator

You can also use the `@CompanyId()` decorator to extract it explicitly in your controller methods.

## Available Roles

- `CompanyRole.ADMIN` - Full access to company resources
- `CompanyRole.MEMBER` - Standard member access

## Error Responses

- `401 Unauthorized` - User is not authenticated
- `403 Forbidden` - User is not a member of the company, company is inactive, or user doesn't have required role
