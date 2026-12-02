import { Module } from '@nestjs/common';
import { MediaModule } from '../media/media.module';
import { AdminPhotosController } from './admin-photos.controller';
import { MePhotosController } from './me-photos.controller';
import { PhotoModerationService } from './photo-moderation.service';
import { PhotosService } from './photos.service';

@Module({
  imports: [MediaModule],
  controllers: [MePhotosController, AdminPhotosController],
  providers: [PhotosService, PhotoModerationService],
  exports: [PhotosService],
})
export class PhotosModule {}
