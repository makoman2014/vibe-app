import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, type ContentType } from '@prisma/client';
import {
  TAG_GROUPS,
  type CategoriesResponse,
  type ContentCard,
  type ContentDetail,
  type ContentListQuery,
  type CursorPage,
  type HomeResponse,
  type Interest,
  type SearchQuery,
} from '@vibe/shared';
import { ApiError } from '../common/api-error';
import type { Env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import {
  cardInclude,
  detailInclude,
  toCard,
  toDetail,
  type CardRow,
  type ViewerState,
} from './content.mapper';
import { decodeCursor, encodeCursor, isUuid } from './cursor';

const SECTION_TITLES: Record<ContentType, string> = {
  pose: 'New poses',
  reel: 'Reel ideas',
  outfit: 'Outfit ideas',
  beauty: 'Beauty',
};

const INTEREST_TO_TYPE: Partial<Record<Interest, ContentType>> = {
  photos: 'pose',
  video: 'reel',
  fashion: 'outfit',
  beauty: 'beauty',
};

@Injectable()
export class ContentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  private get cdn(): string | undefined {
    return this.config.get('CDN_BASE_URL', { infer: true });
  }

  /** Only published items whose publish time has come are visible to the app. */
  publishedWhere(now = new Date()): Prisma.ContentItemWhereInput {
    return { status: 'published', publishedAt: { lte: now } };
  }

  async list(
    type: ContentType,
    query: ContentListQuery,
    userId?: string,
  ): Promise<CursorPage<ContentCard>> {
    const cursor = decodeCursor(query.cursor);
    const and: Prisma.ContentItemWhereInput[] = [this.publishedWhere(), { type }];

    if (query.category) and.push({ category: { slug: query.category, contentType: type } });
    if (query.difficulty) and.push({ difficulty: query.difficulty });
    // AND between tag groups, OR inside a group: ?location=cafe,street&people=solo
    for (const group of TAG_GROUPS) {
      const slugs = query[group];
      if (slugs?.length) and.push({ tags: { some: { tag: { group, slug: { in: slugs } } } } });
    }
    if (cursor) {
      and.push({
        OR: [{ publishedAt: { lt: cursor.at } }, { publishedAt: cursor.at, id: { lt: cursor.id } }],
      });
    }

    const rows = await this.prisma.contentItem.findMany({
      where: { AND: and },
      include: cardInclude,
      orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
    });
    const page = rows.slice(0, query.limit);
    const last = page.at(-1);
    return {
      items: await this.toCards(page, userId),
      nextCursor:
        rows.length > query.limit && last?.publishedAt
          ? encodeCursor(last.publishedAt, last.id)
          : null,
    };
  }

  async detail(type: ContentType, idOrSlug: string, userId?: string): Promise<ContentDetail> {
    const row = await this.prisma.contentItem.findFirst({
      where: {
        ...this.publishedWhere(),
        type,
        ...(isUuid(idOrSlug) ? { id: idOrSlug } : { slug: idOrSlug }),
      },
      include: detailInclude,
    });
    if (!row) throw new ApiError(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Idea not found');

    const [related, reactionCounts, viewer] = await Promise.all([
      this.related(row.id, row.categoryId, userId),
      this.prisma.contentReaction.groupBy({
        by: ['value'],
        where: { contentId: row.id },
        _count: { _all: true },
      }),
      userId ? this.viewerState(userId, [row.id]) : undefined,
    ]);
    const reactions = { up: 0, down: 0 };
    for (const r of reactionCounts) reactions[r.value] = r._count._all;
    return toDetail(row, related, reactions, this.cdn, viewer);
  }

  /** Editor-picked relations first, then the newest items from the same category. */
  private async related(id: string, categoryId: string, userId?: string): Promise<ContentCard[]> {
    const LIMIT = 6;
    const picked = await this.prisma.contentRelation.findMany({
      where: { fromId: id, to: this.publishedWhere() },
      orderBy: { position: 'asc' },
      take: LIMIT,
      include: { to: { include: cardInclude } },
    });
    const rows: CardRow[] = picked.map((r) => r.to);
    if (rows.length < LIMIT) {
      const more = await this.prisma.contentItem.findMany({
        where: {
          ...this.publishedWhere(),
          categoryId,
          id: { notIn: [id, ...rows.map((r) => r.id)] },
        },
        include: cardInclude,
        orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
        take: LIMIT - rows.length,
      });
      rows.push(...more);
    }
    return this.toCards(rows, userId);
  }

  async categories(): Promise<CategoriesResponse> {
    const [categories, tags] = await Promise.all([
      this.prisma.category.findMany({
        where: { isActive: true },
        orderBy: [{ contentType: 'asc' }, { position: 'asc' }, { name: 'asc' }],
      }),
      this.prisma.tag.findMany({ orderBy: [{ group: 'asc' }, { name: 'asc' }] }),
    ]);
    return {
      categories: categories.map((c) => ({
        type: c.contentType,
        slug: c.slug,
        name: c.name,
        description: c.description,
      })),
      tags: tags.map((t) => ({ group: t.group, slug: t.slug, name: t.name })),
    };
  }

  /**
   * Home screen. "For you" follows the interests chosen in onboarding; guests and
   * users without interests get the editor-featured items.
   */
  async home(userId?: string): Promise<HomeResponse> {
    const prefs = userId
      ? await this.prisma.userPreferences.findUnique({ where: { userId } })
      : null;
    const interests = prefs?.interests ?? [];
    const types = interests
      .map((i) => INTEREST_TO_TYPE[i])
      .filter((t): t is ContentType => Boolean(t));
    const wantsTravel = interests.includes('travel');

    const personal: Prisma.ContentItemWhereInput[] = [];
    if (types.length) personal.push({ type: { in: types } });
    if (wantsTravel)
      personal.push({ tags: { some: { tag: { group: 'location', slug: 'travel' } } } });

    const forYouRows = await this.prisma.contentItem.findMany({
      where: {
        ...this.publishedWhere(),
        ...(personal.length ? { OR: personal } : { featuredRank: { not: null } }),
      },
      include: cardInclude,
      orderBy: [
        { featuredRank: { sort: 'asc', nulls: 'last' } },
        { publishedAt: 'desc' },
        { id: 'desc' },
      ],
      take: 10,
    });

    const sectionTypes: ContentType[] = ['pose', 'reel', 'outfit', 'beauty'];
    const sectionRows = await Promise.all(
      sectionTypes.map((type) =>
        this.prisma.contentItem.findMany({
          where: { ...this.publishedWhere(), type },
          include: cardInclude,
          orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
          take: 6,
        }),
      ),
    );

    const allIds = [...forYouRows, ...sectionRows.flat()].map((r) => r.id);
    const viewer = userId ? await this.viewerState(userId, allIds) : undefined;
    return {
      forYou: forYouRows.map((r) => toCard(r, this.cdn, viewer)),
      sections: sectionTypes
        .map((type, i) => ({
          type,
          title: SECTION_TITLES[type],
          items: (sectionRows[i] ?? []).map((r) => toCard(r, this.cdn, viewer)),
        }))
        .filter((s) => s.items.length > 0),
    };
  }

  /**
   * Full-text search (prefix matching, so "win" finds "window") plus trigram
   * similarity for typos. All user input goes in as bound parameters.
   */
  async search(query: SearchQuery, userId?: string): Promise<{ items: ContentCard[] }> {
    const words = query.q.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
    if (words.length === 0) return { items: [] };
    const tsQuery = words
      .slice(0, 8)
      .map((w) => `${w}:*`)
      .join(' & ');

    const typeFilter = query.type
      ? Prisma.sql`AND type = ${query.type}::content_type`
      : Prisma.empty;
    const hits = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT id
      FROM content_items
      WHERE status = 'published'
        AND published_at <= now()
        ${typeFilter}
        AND (
          search_vector @@ to_tsquery('simple', unaccent(${tsQuery}))
          OR unaccent(title) % unaccent(${query.q})
        )
      ORDER BY
        ts_rank(search_vector, to_tsquery('simple', unaccent(${tsQuery})))
          + similarity(unaccent(title), unaccent(${query.q})) DESC,
        published_at DESC
      LIMIT ${query.limit}
    `;
    if (hits.length === 0) return { items: [] };

    const rows = await this.prisma.contentItem.findMany({
      where: { id: { in: hits.map((h) => h.id) } },
      include: cardInclude,
    });
    const byId = new Map(rows.map((r) => [r.id, r]));
    const ordered = hits.map((h) => byId.get(h.id)).filter((r): r is CardRow => Boolean(r));
    return { items: await this.toCards(ordered, userId) };
  }

  /** Throws 404 unless the item is visible to the app (used before save/react). */
  async assertPublished(contentId: string): Promise<void> {
    if (!isUuid(contentId)) throw new ApiError(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Idea not found');
    const count = await this.prisma.contentItem.count({
      where: { id: contentId, ...this.publishedWhere() },
    });
    if (count === 0) throw new ApiError(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Idea not found');
  }

  async toCards(rows: CardRow[], userId?: string): Promise<ContentCard[]> {
    const viewer = userId
      ? await this.viewerState(
          userId,
          rows.map((r) => r.id),
        )
      : undefined;
    return rows.map((r) => toCard(r, this.cdn, viewer));
  }

  private async viewerState(userId: string, ids: string[]): Promise<ViewerState> {
    if (ids.length === 0) return { saved: new Set(), reactions: new Map() };
    const [saved, reactions] = await Promise.all([
      this.prisma.savedItem.findMany({
        where: { userId, contentId: { in: ids } },
        select: { contentId: true },
      }),
      this.prisma.contentReaction.findMany({
        where: { userId, contentId: { in: ids } },
        select: { contentId: true, value: true },
      }),
    ]);
    return {
      saved: new Set(saved.map((s) => s.contentId)),
      reactions: new Map(reactions.map((r) => [r.contentId, r.value])),
    };
  }
}
