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
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  photoUploadUrlSchema,
  setAvatarSchema,
  type PhotoUploadUrlInput,
  type PhotoUploadUrlResponse,
  type SetAvatarInput,
  type UserPhoto,
} from '@vibe/shared';
import { CurrentUser, type AuthUser } from '../auth/auth.decorators';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { PhotosService } from './photos.service';

/**
 * The user's own photos. Upload in two steps:
 * 1. POST /me/photos/upload-url → presigned PUT to the private bucket (type and size signed)
 * 2. the app PUTs the JPEG, then POST /me/photos/:id/confirm (checked, metadata removed).
 */
@ApiTags('me')
@ApiBearerAuth()
@Controller('me')
export class MePhotosController {
  constructor(private readonly photos: PhotosService) {}

  @Get('photos')
  list(@CurrentUser() user: AuthUser): Promise<{ items: UserPhoto[] }> {
    return this.photos.list(user.id);
  }

  @Post('photos/upload-url')
  @Throttle({ default: { limit: 30, ttl: 60 * 60_000 } })
  uploadUrl(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(photoUploadUrlSchema)) body: PhotoUploadUrlInput,
  ): Promise<PhotoUploadUrlResponse> {
    return this.photos.createUploadUrl(user.id, body);
  }

  @Post('photos/:id/confirm')
  @HttpCode(HttpStatus.OK)
  confirm(@CurrentUser() user: AuthUser, @Param('id') id: string): Promise<UserPhoto> {
    return this.photos.confirm(user.id, id);
  }

  @Delete('photos/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string): Promise<void> {
    return this.photos.remove(user.id, id);
  }

  /** Choose one of the user's own photos as profile photo. */
  @Put('avatar')
  @HttpCode(HttpStatus.NO_CONTENT)
  setAvatar(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(setAvatarSchema)) body: SetAvatarInput,
  ): Promise<void> {
    return this.photos.setAvatar(user.id, body.photoId);
  }

  @Delete('avatar')
  @HttpCode(HttpStatus.NO_CONTENT)
  clearAvatar(@CurrentUser() user: AuthUser): Promise<void> {
    return this.photos.clearAvatar(user.id);
  }
}
