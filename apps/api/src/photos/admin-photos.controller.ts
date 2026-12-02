import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { adminPhotoTakedownSchema, type AdminPhotoTakedownInput } from '@vibe/shared';
import type { Request } from 'express';
import { CurrentUser, Roles, type AuthUser } from '../auth/auth.decorators';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { PhotosService } from './photos.service';

/**
 * Admins cannot list or view user photos (they are private). The only admin action
 * is a takedown by photo id, e.g. after a legal request, and it is audit-logged.
 */
@ApiTags('admin')
@ApiBearerAuth()
@Roles('admin')
@Controller('admin/user-photos')
export class AdminPhotosController {
  constructor(private readonly photos: PhotosService) {}

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  takedown(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(adminPhotoTakedownSchema)) body: AdminPhotoTakedownInput,
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
  ): Promise<void> {
    return this.photos.adminTakedown(user.id, id, body.reason, req.ip);
  }
}
