import { Module } from '@nestjs/common';
import { StorageService } from '../media/storage.service';
import { AdminContentController } from './admin-content.controller';
import { AdminContentService } from './admin-content.service';
import { AdminFeedbackController } from './admin-feedback.controller';
import { AdminMediaController } from './admin-media.controller';
import { AdminUsersController } from './admin-users.controller';

@Module({
  controllers: [
    AdminContentController,
    AdminMediaController,
    AdminUsersController,
    AdminFeedbackController,
  ],
  providers: [AdminContentService, StorageService],
})
export class AdminModule {}
