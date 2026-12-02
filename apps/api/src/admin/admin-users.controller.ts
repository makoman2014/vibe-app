import { Body, Controller, Get, HttpStatus, Param, Patch, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  adminUsersQuerySchema,
  roleChangeSchema,
  type AdminUserRow,
  type RoleChangeInput,
} from '@vibe/shared';
import type { Request } from 'express';
import type { z } from 'zod';
import { AuditService } from '../audit/audit.service';
import { CurrentUser, Roles, type AuthUser } from '../auth/auth.decorators';
import { ApiError } from '../common/api-error';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { isUuid } from '../content/cursor';
import { PrismaService } from '../prisma/prisma.service';

const notFound = () => new ApiError(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'User not found');

/** User management: admins only. Personal data shown is limited to what support needs. */
@ApiTags('admin')
@ApiBearerAuth()
@Roles('admin')
@Controller('admin/users')
export class AdminUsersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  async list(
    @Query(new ZodValidationPipe(adminUsersQuerySchema)) q: z.infer<typeof adminUsersQuerySchema>,
  ): Promise<{ items: AdminUserRow[] }> {
    const rows = await this.prisma.user.findMany({
      where: {
        deletionRequestedAt: null,
        ...(q.role ? { role: q.role } : {}),
        ...(q.q ? { email: { contains: q.q.toLowerCase() } } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: q.limit,
      select: {
        id: true,
        email: true,
        displayName: true,
        role: true,
        createdAt: true,
        lastLoginAt: true,
      },
    });
    return {
      items: rows.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
        lastLoginAt: r.lastLoginAt?.toISOString() ?? null,
      })),
    };
  }

  @Patch(':id/role')
  async changeRole(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(roleChangeSchema)) body: RoleChangeInput,
    @CurrentUser() actor: AuthUser,
    @Req() req: Request,
  ): Promise<AdminUserRow> {
    if (!isUuid(id)) throw notFound();
    if (id === actor.id) {
      throw new ApiError(
        HttpStatus.BAD_REQUEST,
        'VALIDATION_ERROR',
        'You cannot change your own role',
      );
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      const before = await tx.user.findUnique({ where: { id }, select: { role: true } });
      if (!before) throw notFound();
      const user = await tx.user.update({
        where: { id },
        data: { role: body.role },
        select: {
          id: true,
          email: true,
          displayName: true,
          role: true,
          createdAt: true,
          lastLoginAt: true,
        },
      });
      await this.audit.log(
        {
          actorId: actor.id,
          action: 'user.role_change',
          entityType: 'user',
          entityId: id,
          changes: { before: before.role, after: body.role },
          ip: req.ip,
        },
        tx,
      );
      return user;
    });
    return {
      ...updated,
      createdAt: updated.createdAt.toISOString(),
      lastLoginAt: updated.lastLoginAt?.toISOString() ?? null,
    };
  }
}
