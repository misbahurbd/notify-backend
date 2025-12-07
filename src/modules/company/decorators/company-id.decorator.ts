import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

export const CompanyId = createParamDecorator((_, ctx: ExecutionContext): string | null => {
  const request = ctx.switchToHttp().getRequest<Request>();

  const headerValue = request.headers?.['company-id'];

  if (headerValue) {
    return typeof headerValue === 'string' ? headerValue : String(headerValue);
  }

  return null;
});
