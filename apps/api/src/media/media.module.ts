import { Module } from '@nestjs/common';
import { LocalMediaController } from './local-media.controller';
import { StorageService } from './storage.service';

@Module({
  controllers: [LocalMediaController],
  providers: [StorageService],
  exports: [StorageService],
})
export class MediaModule {}
