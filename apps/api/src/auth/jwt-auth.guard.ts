import { HttpStatus, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ApiError } from '../common/api-error';
import { PrismaService } from '../prisma/prisma.service';
import { IS_OPTIONAL_AUTH_KEY, IS_PUBLIC_KEY, type AuthUser } from './auth.decorators';
import { TokensService } from './tokens.service';

/**
 * Global guard: every route needs a valid access token unless marked @Public().
 * The user is re-read from the database on each request, so a role change or an
 * account deletion takes effect immediately instead of after the token expires.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokensService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) return true;
    const optional = this.reflector.getAllAndOverride<boolean>(IS_OPTIONAL_AUTH_KEY, targets);

    const req = context.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const token = this.extractBearer(req);
    if (!token) {
      if (optional) return true;
      throw new ApiError(HttpStatus.UNAUTHORIZED, 'UNAUTHORIZED', 'Sign in required');
    }

    let sub: string;
    try {
      sub = (await this.tokens.verifyAccessToken(token)).sub;
    } catch (err) {
      const expired = err instanceof Error && err.name === 'TokenExpiredError';
      throw new ApiError(
        HttpStatus.UNAUTHORIZED,
        expired ? 'TOKEN_EXPIRED' : 'UNAUTHORIZED',
        expired ? 'Access token expired' : 'Invalid access token',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: sub },
      select: { id: true, role: true, deletionRequestedAt: true },
    });
    if (!user || user.deletionRequestedAt) {
      throw new ApiError(HttpStatus.UNAUTHORIZED, 'UNAUTHORIZED', 'Invalid access token');
    }
    req.user = { id: user.id, role: user.role };
    return true;
  }

  private extractBearer(req: Request): string | undefined {
    const header = req.headers.authorization;
    if (!header) return undefined;
    const [scheme, value] = header.split(' ');
    return scheme?.toLowerCase() === 'bearer' && value ? value : undefined;
  }
}
