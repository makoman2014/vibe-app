import { Module } from '@nestjs/common';
import { MediaModule } from '../media/media.module';
import { AdminContentController } from './admin-content.controller';
import { AdminContentService } from './admin-content.service';
import { AdminFeedbackController } from './admin-feedback.controller';
import { AdminMediaController } from './admin-media.controller';
import { AdminUsersController } from './admin-users.controller';

@Module({
  imports: [MediaModule],
  controllers: [
    AdminContentController,
    AdminMediaController,
    AdminUsersController,
    AdminFeedbackController,
  ],
  providers: [AdminContentService],
})
export class AdminModule {}
