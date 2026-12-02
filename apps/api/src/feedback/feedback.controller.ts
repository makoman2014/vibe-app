import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { feedbackSchema, type FeedbackInput } from '@vibe/shared';
import { CurrentUser, type AuthUser } from '../auth/auth.decorators';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('feedback')
@ApiBearerAuth()
@Controller('feedback')
export class FeedbackController {
  constructor(private readonly prisma: PrismaService) {}

  /** "Send feedback" in Profile. Limited to stop spam. */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: { limit: 10, ttl: 60 * 60_000 } })
  async create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(feedbackSchema)) body: FeedbackInput,
  ): Promise<{ id: string }> {
    const row = await this.prisma.feedback.create({
      data: {
        userId: user.id,
        category: body.category,
        message: body.message,
        appVersion: body.appVersion ?? null,
        platform: body.platform ?? null,
      },
      select: { id: true },
    });
    return row;
  }
}
