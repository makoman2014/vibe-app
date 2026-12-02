import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../auth/auth.decorators';
import type { HealthResponse } from '@vibe/shared';
import { PrismaService } from '../prisma/prisma.service';

const startedAt = Date.now();

@ApiTags('health')
@Public()
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  /** Liveness: the process is up. Does not touch the database. */
  @Get()
  @ApiOkResponse({ description: 'Service is alive' })
  live(): HealthResponse {
    return {
      status: 'ok',
      version: process.env.npm_package_version ?? '0.0.0',
      // Render sets RENDER_GIT_COMMIT; the deploy workflow waits for the expected commit.
      commit: process.env.RENDER_GIT_COMMIT ?? process.env.GIT_COMMIT ?? null,
      uptimeSec: Math.round((Date.now() - startedAt) / 1000),
    };
  }

  /** Readiness: the database answers. Used by the hosting platform before routing traffic. */
  @Get('ready')
  @ApiOkResponse({ description: 'Service and database are ready' })
  async ready(): Promise<{ status: 'ok'; database: 'ok' }> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', database: 'ok' };
    } catch {
      throw new ServiceUnavailableException('Database is not reachable');
    }
  }
}
