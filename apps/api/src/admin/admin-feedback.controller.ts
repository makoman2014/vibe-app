import { Body, Controller, Get, HttpStatus, Param, Patch, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { adminFeedbackQuerySchema, feedbackStatusSchema } from '@vibe/shared';
import type { Request } from 'express';
import { z } from 'zod';
import { AuditService } from '../audit/audit.service';
import { CurrentUser, Roles, type AuthUser } from '../auth/auth.decorators';
import { ApiError } from '../common/api-error';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { isUuid } from '../content/cursor';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('admin')
@ApiBearerAuth()
@Roles('editor', 'admin')
@Controller('admin')
export class AdminFeedbackController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Get('feedback')
  async list(
    @Query(new ZodValidationPipe(adminFeedbackQuerySchema))
    q: z.infer<typeof adminFeedbackQuerySchema>,
  ) {
    const rows = await this.prisma.feedback.findMany({
      where: {
        ...(q.status ? { status: q.status } : {}),
        ...(q.category ? { category: q.category } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: q.limit,
      select: {
        id: true,
        category: true,
        message: true,
        appVersion: true,
        platform: true,
        status: true,
        createdAt: true,
      },
    });
    return { items: rows };
  }

  @Patch('feedback/:id')
  async setStatus(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(feedbackStatusSchema)) body: z.infer<typeof feedbackStatusSchema>,
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
  ): Promise<{ id: string; status: string }> {
    const notFound = new ApiError(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Feedback not found');
    if (!isUuid(id)) throw notFound;
    const res = await this.prisma.feedback.updateMany({
      where: { id },
      data: { status: body.status },
    });
    if (res.count === 0) throw notFound;
    await this.audit.log({
      actorId: user.id,
      action: 'feedback.status',
      entityType: 'feedback',
      entityId: id,
      changes: { after: body.status },
      ip: req.ip,
    });
    return { id, status: body.status };
  }

  /** Who changed what. Admins only. */
  @Get('audit')
  @Roles('admin')
  async auditLog(
    @Query(
      new ZodValidationPipe(
        z.object({ limit: z.coerce.number().int().min(1).max(200).default(100) }),
      ),
    )
    q: {
      limit: number;
    },
  ) {
    const rows = await this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: q.limit,
      include: { actor: { select: { email: true } } },
    });
    return {
      items: rows.map((r) => ({
        id: r.id.toString(),
        actorEmail: r.actor?.email ?? null,
        action: r.action,
        entityType: r.entityType,
        entityId: r.entityId,
        changes: r.changes,
        createdAt: r.createdAt.toISOString(),
      })),
    };
  }
}
