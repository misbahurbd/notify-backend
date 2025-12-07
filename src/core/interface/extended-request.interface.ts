import { Request } from 'express';
import { SessionUser } from './session-user.interface';

export type ExtendedRequest = Request & {
  session: {
    regenerate: (cb: (err?: Error) => void) => void;
    login: (user: SessionUser, done: (err?: Error) => void) => void;
  };
};
