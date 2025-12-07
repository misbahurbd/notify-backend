import { Request } from 'express';
import { SessionUser } from './session-user.interface';
import { CompanyMembership, Company } from 'src/generated/prisma/client';

export type ExtendedRequest = Request & {
  session: {
    regenerate: (cb: (err?: Error) => void) => void;
    login: (user: SessionUser, done: (err?: Error) => void) => void;
  };
  companyMembership?: CompanyMembership & {
    company: Pick<Company, 'id' | 'name' | 'isActive' | 'isDeleted'>;
  };
};
