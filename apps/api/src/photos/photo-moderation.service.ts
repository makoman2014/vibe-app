import { Injectable } from '@nestjs/common';

export type ModerationVerdict = 'ok' | 'blocked';

/**
 * Moderation hook, called for every user photo before it becomes visible (even to
 * its owner). v2 photos are private, so the default lets everything through.
 *
 * Before photos can ever be shared with other people, plug a real check in here:
 * - Cloudflare CSAM Scanning Tool on the R2 bucket (free, required step for any
 *   app with uploads used by minors-adjacent audiences), and
 * - a nudity/violence classifier (e.g. AWS Rekognition DetectModerationLabels).
 * Return 'blocked' and the photo is deleted and the upload refused.
 */
@Injectable()
export class PhotoModerationService {
  async review(_jpeg: Buffer): Promise<ModerationVerdict> {
    return 'ok';
  }
}
