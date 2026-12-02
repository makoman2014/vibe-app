import type { Request } from 'express';
import type { AuthUser } from '../auth/auth.decorators';

export function actorOf(user: AuthUser, req: Request): { id: string; ip?: string } {
  return { id: user.id, ip: req.ip };
}
