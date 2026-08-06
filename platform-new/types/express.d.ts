import { CurrentUser, UserTokenPayload } from './common.types';

declare global {
  namespace Express {
    interface Request {
      currentUser?: CurrentUser;
      requestId?: string;
    }
  }
}

export {};
