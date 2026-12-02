import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  contentListQuerySchema,
  reactionSchema,
  searchQuerySchema,
  type CategoriesResponse,
  type ContentCard,
  type ContentDetail,
  type ContentListQuery,
  type CursorPage,
  type HomeResponse,
  type ReactionInput,
  type SearchQuery,
} from '@vibe/shared';
import { CurrentUser, OptionalAuth, Public, type AuthUser } from '../auth/auth.decorators';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { PrismaService } from '../prisma/prisma.service';
import { ContentService } from './content.service';
import { isUuid } from './cursor';

const listPipe = new ZodValidationPipe(contentListQuerySchema);

@ApiTags('content')
@Controller()
export class ContentController {
  constructor(
    private readonly content: ContentService,
    private readonly prisma: PrismaService,
  ) {}

  @Public()
  @Get('categories')
  @Header('Cache-Control', 'public, max-age=300')
  categories(): Promise<CategoriesResponse> {
    return this.content.categories();
  }

  @OptionalAuth()
  @Get('home')
  home(@CurrentUser() user?: AuthUser): Promise<HomeResponse> {
    return this.content.home(user?.id);
  }

  @OptionalAuth()
  @Get('search')
  search(
    @Query(new ZodValidationPipe(searchQuerySchema)) query: SearchQuery,
    @CurrentUser() user?: AuthUser,
  ): Promise<{ items: ContentCard[] }> {
    return this.content.search(query, user?.id);
  }

  @OptionalAuth()
  @Get('poses')
  poses(
    @Query(listPipe) q: ContentListQuery,
    @CurrentUser() u?: AuthUser,
  ): Promise<CursorPage<ContentCard>> {
    return this.content.list('pose', q, u?.id);
  }

  @OptionalAuth()
  @Get('poses/:idOrSlug')
  pose(@Param('idOrSlug') id: string, @CurrentUser() u?: AuthUser): Promise<ContentDetail> {
    return this.content.detail('pose', id, u?.id);
  }

  @OptionalAuth()
  @Get('reels')
  reels(
    @Query(listPipe) q: ContentListQuery,
    @CurrentUser() u?: AuthUser,
  ): Promise<CursorPage<ContentCard>> {
    return this.content.list('reel', q, u?.id);
  }

  @OptionalAuth()
  @Get('reels/:idOrSlug')
  reel(@Param('idOrSlug') id: string, @CurrentUser() u?: AuthUser): Promise<ContentDetail> {
    return this.content.detail('reel', id, u?.id);
  }

  @OptionalAuth()
  @Get('outfits')
  outfits(
    @Query(listPipe) q: ContentListQuery,
    @CurrentUser() u?: AuthUser,
  ): Promise<CursorPage<ContentCard>> {
    return this.content.list('outfit', q, u?.id);
  }

  @OptionalAuth()
  @Get('outfits/:idOrSlug')
  outfit(@Param('idOrSlug') id: string, @CurrentUser() u?: AuthUser): Promise<ContentDetail> {
    return this.content.detail('outfit', id, u?.id);
  }

  /** 👍 / 👎 on an idea. Sending again changes the vote. */
  @Put('content/:contentId/reaction')
  async react(
    @CurrentUser() user: AuthUser,
    @Param('contentId') contentId: string,
    @Body(new ZodValidationPipe(reactionSchema)) body: ReactionInput,
  ): Promise<{ value: ReactionInput['value'] }> {
    await this.content.assertPublished(contentId);
    await this.prisma.contentReaction.upsert({
      where: { userId_contentId: { userId: user.id, contentId } },
      create: { userId: user.id, contentId, value: body.value },
      update: { value: body.value },
    });
    return { value: body.value };
  }

  @Delete('content/:contentId/reaction')
  @HttpCode(HttpStatus.NO_CONTENT)
  async unreact(
    @CurrentUser() user: AuthUser,
    @Param('contentId') contentId: string,
  ): Promise<void> {
    if (!isUuid(contentId)) return;
    await this.prisma.contentReaction.deleteMany({ where: { userId: user.id, contentId } });
  }
}
