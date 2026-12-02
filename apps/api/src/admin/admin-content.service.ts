import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, type ContentStatus, type TagGroup } from '@prisma/client';
import type {
  AdminContentCreateInput,
  AdminContentFull,
  AdminContentListQuery,
  AdminContentRow,
  CursorPage,
} from '@vibe/shared';
import { AuditService } from '../audit/audit.service';
import { ApiError } from '../common/api-error';
import type { Env } from '../config/env';
import { detailInclude, toDetail } from '../content/content.mapper';
import { decodeCursor, encodeCursor, isUuid } from '../content/cursor';
import { PrismaService } from '../prisma/prisma.service';

export const PLACEHOLDER_LICENSE = 'placeholder';

const invalid = (message: string, details?: unknown) =>
  new ApiError(HttpStatus.BAD_REQUEST, 'VALIDATION_ERROR', message, details);
const notFound = () => new ApiError(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Content not found');

type Tx = Prisma.TransactionClient;

interface Actor {
  id: string;
  ip?: string;
}

/** Content management for editors and admins: all statuses are visible here. */
@Injectable()
export class AdminContentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async list(query: AdminContentListQuery): Promise<CursorPage<AdminContentRow>> {
    const cursor = decodeCursor(query.cursor);
    const rows = await this.prisma.contentItem.findMany({
      where: {
        ...(query.type ? { type: query.type } : {}),
        ...(query.status ? { status: query.status } : {}),
        ...(query.q
          ? {
              OR: [
                { title: { contains: query.q, mode: 'insensitive' } },
                { slug: { contains: query.q.toLowerCase() } },
              ],
            }
          : {}),
        ...(cursor
          ? {
              OR: [
                { updatedAt: { lt: cursor.at } },
                { updatedAt: cursor.at, id: { lt: cursor.id } },
              ],
            }
          : {}),
      },
      include: { category: { select: { slug: true } } },
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
    });
    const page = rows.slice(0, query.limit);
    const last = page.at(-1);
    return {
      items: page.map((r) => ({
        id: r.id,
        type: r.type,
        slug: r.slug,
        title: r.title,
        status: r.status,
        categorySlug: r.category.slug,
        publishedAt: r.publishedAt?.toISOString() ?? null,
        updatedAt: r.updatedAt.toISOString(),
        hasCover: Boolean(r.coverMediaId),
      })),
      nextCursor: rows.length > query.limit && last ? encodeCursor(last.updatedAt, last.id) : null,
    };
  }

  async get(id: string): Promise<AdminContentFull> {
    if (!isUuid(id)) throw notFound();
    const row = await this.prisma.contentItem.findUnique({
      where: { id },
      include: { ...detailInclude, relatedFrom: { orderBy: { position: 'asc' } } },
    });
    if (!row) throw notFound();
    const {
      related: _r,
      reactions: _x,
      ...detail
    } = toDetail(row, [], { up: 0, down: 0 }, this.config.get('CDN_BASE_URL', { infer: true }));
    return {
      ...detail,
      publishedAt: row.publishedAt?.toISOString() ?? null,
      status: row.status,
      featuredRank: row.featuredRank,
      coverMediaId: row.coverMediaId,
      mediaIds: row.media.map((m) => m.mediaId),
      relatedIds: row.relatedFrom.map((r) => r.toId),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async create(input: AdminContentCreateInput, actor: Actor): Promise<AdminContentFull> {
    const id = await this.withSlugCheck(() =>
      this.prisma.$transaction(async (tx) => {
        const refs = await this.resolveRefs(tx, input);
        const item = await tx.contentItem.create({
          data: {
            type: input.type,
            ...this.baseData(input, refs.categoryId),
            status: 'draft',
            createdById: actor.id,
            ...this.detailCreate(input),
          },
        });
        await this.writeLinks(tx, item.id, input, refs.tagIds);
        await this.audit.log(
          {
            actorId: actor.id,
            action: 'content.create',
            entityType: 'content',
            entityId: item.id,
            changes: { slug: input.slug, type: input.type },
            ip: actor.ip,
          },
          tx,
        );
        return item.id;
      }),
    );
    return this.get(id);
  }

  async update(
    id: string,
    input: AdminContentCreateInput,
    actor: Actor,
  ): Promise<AdminContentFull> {
    if (!isUuid(id)) throw notFound();
    await this.withSlugCheck(() =>
      this.prisma.$transaction(async (tx) => {
        const existing = await tx.contentItem.findUnique({ where: { id } });
        if (!existing) throw notFound();
        if (existing.type !== input.type) throw invalid('The content type cannot be changed');
        if (input.relatedIds.includes(id)) throw invalid('An idea cannot be related to itself');

        const refs = await this.resolveRefs(tx, input);
        await tx.contentItem.update({
          where: { id },
          data: this.baseData(input, refs.categoryId),
        });
        // Type details are replaced as a whole (simpler and safe inside one transaction).
        if (input.type === 'pose') {
          await tx.poseDetail.upsert({
            where: { contentId: id },
            create: { contentId: id, ...input.pose },
            update: input.pose,
          });
        } else if (input.type === 'reel') {
          await tx.reelDetail.deleteMany({ where: { contentId: id } });
          await tx.contentItem.update({ where: { id }, data: this.detailCreate(input) });
        } else {
          await tx.outfitDetail.deleteMany({ where: { contentId: id } });
          await tx.contentItem.update({ where: { id }, data: this.detailCreate(input) });
        }
        await tx.contentTag.deleteMany({ where: { contentId: id } });
        await tx.contentMedia.deleteMany({ where: { contentId: id } });
        await tx.contentRelation.deleteMany({ where: { fromId: id } });
        await this.writeLinks(tx, id, input, refs.tagIds);
        await this.audit.log(
          {
            actorId: actor.id,
            action: 'content.update',
            entityType: 'content',
            entityId: id,
            changes: {
              before: { slug: existing.slug, title: existing.title },
              after: { slug: input.slug, title: input.title },
            },
            ip: actor.ip,
          },
          tx,
        );
      }),
    );
    return this.get(id);
  }

  /**
   * Publishing rules: a cover image is required and no image may still be a
   * placeholder, because every published image needs known rights (source + license).
   * publishAt in the future schedules the item.
   */
  async publish(id: string, actor: Actor, publishAt?: Date): Promise<AdminContentFull> {
    if (!isUuid(id)) throw notFound();
    const item = await this.prisma.contentItem.findUnique({
      where: { id },
      include: { cover: true, media: { include: { media: true } } },
    });
    if (!item) throw notFound();

    const problems: string[] = [];
    if (!item.cover) problems.push('Add a cover image');
    const images = [item.cover, ...item.media.map((m) => m.media)].filter(Boolean);
    if (images.some((m) => m!.license.trim().toLowerCase() === PLACEHOLDER_LICENSE)) {
      problems.push('Replace placeholder images with images you have the rights to');
    }
    if (problems.length) throw invalid('This idea cannot be published yet', problems);

    await this.setStatus(id, 'published', actor, publishAt ?? new Date());
    return this.get(id);
  }

  async unpublish(id: string, actor: Actor): Promise<AdminContentFull> {
    await this.setStatus(id, 'draft', actor, null);
    return this.get(id);
  }

  async archive(id: string, actor: Actor): Promise<AdminContentFull> {
    await this.setStatus(id, 'archived', actor, undefined);
    return this.get(id);
  }

  /** Admin only. Users' saves and collection entries for it go too (cascade). */
  async remove(id: string, actor: Actor): Promise<void> {
    if (!isUuid(id)) throw notFound();
    await this.prisma.$transaction(async (tx) => {
      const item = await tx.contentItem.findUnique({ where: { id } });
      if (!item) throw notFound();
      await tx.contentItem.delete({ where: { id } });
      await this.audit.log(
        {
          actorId: actor.id,
          action: 'content.delete',
          entityType: 'content',
          entityId: id,
          changes: { slug: item.slug, title: item.title, status: item.status },
          ip: actor.ip,
        },
        tx,
      );
    });
  }

  private async setStatus(
    id: string,
    status: ContentStatus,
    actor: Actor,
    publishedAt: Date | null | undefined,
  ): Promise<void> {
    if (!isUuid(id)) throw notFound();
    await this.prisma.$transaction(async (tx) => {
      const before = await tx.contentItem.findUnique({ where: { id }, select: { status: true } });
      if (!before) throw notFound();
      await tx.contentItem.update({
        where: { id },
        data: { status, ...(publishedAt !== undefined ? { publishedAt } : {}) },
      });
      await this.audit.log(
        {
          actorId: actor.id,
          action: `content.${status === 'published' ? 'publish' : status === 'draft' ? 'unpublish' : 'archive'}`,
          entityType: 'content',
          entityId: id,
          changes: {
            before: before.status,
            after: status,
            ...(publishedAt ? { publishedAt: publishedAt.toISOString() } : {}),
          },
          ip: actor.ip,
        },
        tx,
      );
    });
  }

  private baseData(input: AdminContentCreateInput, categoryId: string) {
    return {
      slug: input.slug,
      title: input.title,
      summary: input.summary,
      categoryId,
      difficulty: input.difficulty ?? null,
      isPremium: input.isPremium,
      featuredRank: input.featuredRank ?? null,
      coverMediaId: input.coverMediaId ?? null,
    };
  }

  private detailCreate(input: AdminContentCreateInput) {
    if (input.type === 'pose') return { pose: { create: input.pose } };
    if (input.type === 'reel') {
      const { shots, ...reel } = input.reel;
      return {
        reel: {
          create: {
            ...reel,
            totalDurationSec: shots.reduce((sum, s) => sum + s.durationSec, 0),
            shots: { create: shots.map((s, i) => ({ ...s, position: i + 1 })) },
          },
        },
      };
    }
    const { items, ...outfit } = input.outfit;
    return {
      outfit: {
        create: {
          ...outfit,
          items: { create: items.map((it, i) => ({ ...it, position: i + 1 })) },
        },
      },
    };
  }

  /** Checks that category, tags, images and related ideas exist; lists everything unknown. */
  private async resolveRefs(
    tx: Tx,
    input: AdminContentCreateInput,
  ): Promise<{ categoryId: string; tagIds: string[] }> {
    const problems: string[] = [];
    const category = await tx.category.findUnique({
      where: { contentType_slug: { contentType: input.type, slug: input.categorySlug } },
    });
    if (!category) problems.push(`Unknown ${input.type} category "${input.categorySlug}"`);

    const pairs = [...new Set(input.tags)].map((t) => {
      const [group, slug] = t.split(':') as [TagGroup, string];
      return { group, slug };
    });
    const tags = pairs.length
      ? await tx.tag.findMany({
          where: { OR: pairs.map((p) => ({ group: p.group, slug: p.slug })) },
        })
      : [];
    for (const p of pairs) {
      if (!tags.some((t) => t.group === p.group && t.slug === p.slug)) {
        problems.push(`Unknown tag "${p.group}:${p.slug}"`);
      }
    }

    const mediaIds = [
      ...new Set([...(input.coverMediaId ? [input.coverMediaId] : []), ...input.mediaIds]),
    ];
    if (mediaIds.length) {
      const found = await tx.mediaAsset.count({ where: { id: { in: mediaIds } } });
      if (found !== mediaIds.length) problems.push('Some images do not exist');
    }
    const relatedIds = [...new Set(input.relatedIds)];
    if (relatedIds.length) {
      const found = await tx.contentItem.count({ where: { id: { in: relatedIds } } });
      if (found !== relatedIds.length) problems.push('Some related ideas do not exist');
    }
    if (problems.length || !category) throw invalid('Some references are invalid', problems);
    return { categoryId: category.id, tagIds: tags.map((t) => t.id) };
  }

  private async writeLinks(
    tx: Tx,
    id: string,
    input: AdminContentCreateInput,
    tagIds: string[],
  ): Promise<void> {
    if (tagIds.length) {
      await tx.contentTag.createMany({ data: tagIds.map((tagId) => ({ contentId: id, tagId })) });
    }
    const media = [...new Set(input.mediaIds)];
    if (media.length) {
      await tx.contentMedia.createMany({
        data: media.map((mediaId, position) => ({ contentId: id, mediaId, position })),
      });
    }
    const related = [...new Set(input.relatedIds)].filter((r) => r !== id);
    if (related.length) {
      await tx.contentRelation.createMany({
        data: related.map((toId, position) => ({ fromId: id, toId, position })),
      });
    }
  }

  private async withSlugCheck<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ApiError(HttpStatus.CONFLICT, 'CONFLICT', 'This slug is already used');
      }
      throw err;
    }
  }
}
