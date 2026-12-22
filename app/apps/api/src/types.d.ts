import type { HydratedDocument } from 'mongoose';
import type { TokenPayload } from './lib/util.js';

declare global {
  namespace Express {
    interface Request {
      user?: HydratedDocument<Record<string, any>> & { _id: any };
      auth?: TokenPayload;
    }
  }
}
export {};
