import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  adminContentCreateSchema,
  adminContentListQuerySchema,
  type AdminContentCreateInput,
  type AdminContentFull,
  type AdminContentListQuery,
  type AdminContentRow,
  type CursorPage,
} from '@vibe/shared';
import type { Request } from 'express';
import { z } from 'zod';
import { CurrentUser, Roles, type AuthUser } from '../auth/auth.decorators';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AdminContentService } from './admin-content.service';
import { actorOf } from './admin.util';

const publishSchema = z.object({ publishAt: z.coerce.date().optional() }).default({});
const bodyPipe = new ZodValidationPipe(adminContentCreateSchema);

@ApiTags('admin')
@ApiBearerAuth()
@Roles('editor', 'admin')
@Controller('admin/content')
export class AdminContentController {
  constructor(private readonly content: AdminContentService) {}

  @Get()
  list(
    @Query(new ZodValidationPipe(adminContentListQuerySchema)) q: AdminContentListQuery,
  ): Promise<CursorPage<AdminContentRow>> {
    return this.content.list(q);
  }

  @Get(':id')
  get(@Param('id') id: string): Promise<AdminContentFull> {
    return this.content.get(id);
  }

  @Post()
  create(
    @Body(bodyPipe) body: AdminContentCreateInput,
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
  ): Promise<AdminContentFull> {
    return this.content.create(body, actorOf(user, req));
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body(bodyPipe) body: AdminContentCreateInput,
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
  ): Promise<AdminContentFull> {
    return this.content.update(id, body, actorOf(user, req));
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  publish(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(publishSchema)) body: { publishAt?: Date },
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
  ): Promise<AdminContentFull> {
    return this.content.publish(id, actorOf(user, req), body.publishAt);
  }

  @Post(':id/unpublish')
  @HttpCode(HttpStatus.OK)
  unpublish(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
  ): Promise<AdminContentFull> {
    return this.content.unpublish(id, actorOf(user, req));
  }

  @Post(':id/archive')
  @HttpCode(HttpStatus.OK)
  archive(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
  ): Promise<AdminContentFull> {
    return this.content.archive(id, actorOf(user, req));
  }

  @Delete(':id')
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
  ): Promise<void> {
    return this.content.remove(id, actorOf(user, req));
  }
}
