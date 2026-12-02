import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import type { CollectionSummary, ContentCard, CursorPage, SavesQuery } from '@vibe/shared';
import { ApiError } from '../common/api-error';
import type { Env } from '../config/env';
import { cardInclude, mediaRef } from '../content/content.mapper';
import { ContentService } from '../content/content.service';
import { decodeCursor, encodeCursor, isUuid } from '../content/cursor';
import { PrismaService } from '../prisma/prisma.service';

export const MAX_COLLECTIONS_PER_USER = 50;

const notFound = (what: string) =>
  new ApiError(HttpStatus.NOT_FOUND, 'NOT_FOUND', `${what} not found`);

/** The user's saved ideas and collections. Every query is scoped to the signed-in user. */
@Injectable()
export class LibraryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly content: ContentService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  // ───────────── Saves ─────────────

  async listSaves(userId: string, query: SavesQuery): Promise<CursorPage<ContentCard>> {
    const cursor = decodeCursor(query.cursor);
    const rows = await this.prisma.savedItem.findMany({
      where: {
        userId,
        content: { ...this.content.publishedWhere(), ...(query.type ? { type: query.type } : {}) },
        ...(cursor
          ? {
              OR: [
                { createdAt: { lt: cursor.at } },
                { createdAt: cursor.at, contentId: { lt: cursor.id } },
              ],
            }
          : {}),
      },
      include: { content: { include: cardInclude } },
      orderBy: [{ createdAt: 'desc' }, { contentId: 'desc' }],
      take: query.limit + 1,
    });
    const page = rows.slice(0, query.limit);
    const last = page.at(-1);
    return {
      items: await this.content.toCards(
        page.map((r) => r.content),
        userId,
      ),
      nextCursor:
        rows.length > query.limit && last ? encodeCursor(last.createdAt, last.contentId) : null,
    };
  }

  async save(userId: string, contentId: string): Promise<void> {
    await this.content.assertPublished(contentId);
    await this.prisma.savedItem.upsert({
      where: { userId_contentId: { userId, contentId } },
      create: { userId, contentId },
      update: {},
    });
  }

  /** Unsaving also removes the idea from the user's collections. */
  async unsave(userId: string, contentId: string): Promise<void> {
    if (!isUuid(contentId)) return;
    await this.prisma.$transaction([
      this.prisma.collectionItem.deleteMany({ where: { contentId, collection: { userId } } }),
      this.prisma.savedItem.deleteMany({ where: { userId, contentId } }),
    ]);
  }

  // ───────────── Collections ─────────────

  async listCollections(userId: string): Promise<CollectionSummary[]> {
    const collections = await this.prisma.collection.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: { select: { items: { where: { content: this.content.publishedWhere() } } } },
        items: {
          where: { content: this.content.publishedWhere() },
          orderBy: { addedAt: 'desc' },
          take: 1,
          include: { content: { include: { cover: true } } },
        },
      },
    });
    const cdn = this.config.get('CDN_BASE_URL', { infer: true });
    return collections.map((c) => ({
      id: c.id,
      name: c.name,
      itemCount: c._count.items,
      cover: mediaRef(c.items[0]?.content.cover ?? null, cdn),
      updatedAt: c.updatedAt.toISOString(),
    }));
  }

  async createCollection(userId: string, name: string): Promise<CollectionSummary> {
    const count = await this.prisma.collection.count({ where: { userId } });
    if (count >= MAX_COLLECTIONS_PER_USER) {
      throw new ApiError(
        HttpStatus.CONFLICT,
        'CONFLICT',
        `You can have up to ${MAX_COLLECTIONS_PER_USER} collections`,
      );
    }
    const c = await this.withUniqueName(() =>
      this.prisma.collection.create({ data: { userId, name } }),
    );
    return {
      id: c.id,
      name: c.name,
      itemCount: 0,
      cover: null,
      updatedAt: c.updatedAt.toISOString(),
    };
  }

  async renameCollection(userId: string, id: string, name: string): Promise<void> {
    await this.ownCollection(userId, id);
    await this.withUniqueName(() =>
      this.prisma.collection.update({ where: { id }, data: { name } }),
    );
  }

  /** Deletes the collection only; the ideas stay in Saved. */
  async deleteCollection(userId: string, id: string): Promise<void> {
    await this.ownCollection(userId, id);
    await this.prisma.collection.delete({ where: { id } });
  }

  async collectionItems(
    userId: string,
    id: string,
    query: SavesQuery,
  ): Promise<CursorPage<ContentCard>> {
    await this.ownCollection(userId, id);
    const cursor = decodeCursor(query.cursor);
    const rows = await this.prisma.collectionItem.findMany({
      where: {
        collectionId: id,
        content: { ...this.content.publishedWhere(), ...(query.type ? { type: query.type } : {}) },
        ...(cursor
          ? {
              OR: [
                { addedAt: { lt: cursor.at } },
                { addedAt: cursor.at, contentId: { lt: cursor.id } },
              ],
            }
          : {}),
      },
      include: { content: { include: cardInclude } },
      orderBy: [{ addedAt: 'desc' }, { contentId: 'desc' }],
      take: query.limit + 1,
    });
    const page = rows.slice(0, query.limit);
    const last = page.at(-1);
    return {
      items: await this.content.toCards(
        page.map((r) => r.content),
        userId,
      ),
      nextCursor:
        rows.length > query.limit && last ? encodeCursor(last.addedAt, last.contentId) : null,
    };
  }

  /** Adding to a collection also saves the idea, so Saved always shows everything. */
  async addToCollection(userId: string, id: string, contentId: string): Promise<void> {
    await this.ownCollection(userId, id);
    await this.content.assertPublished(contentId);
    await this.prisma.$transaction([
      this.prisma.savedItem.upsert({
        where: { userId_contentId: { userId, contentId } },
        create: { userId, contentId },
        update: {},
      }),
      this.prisma.collectionItem.upsert({
        where: { collectionId_contentId: { collectionId: id, contentId } },
        create: { collectionId: id, contentId },
        update: {},
      }),
      this.prisma.collection.update({ where: { id }, data: { updatedAt: new Date() } }),
    ]);
  }

  async removeFromCollection(userId: string, id: string, contentId: string): Promise<void> {
    await this.ownCollection(userId, id);
    if (!isUuid(contentId)) return;
    await this.prisma.collectionItem.deleteMany({ where: { collectionId: id, contentId } });
  }

  /** 404 for someone else's collection too, so ids of other users' collections do not leak. */
  private async ownCollection(userId: string, id: string): Promise<void> {
    if (!isUuid(id)) throw notFound('Collection');
    const found = await this.prisma.collection.count({ where: { id, userId } });
    if (found === 0) throw notFound('Collection');
  }

  private async withUniqueName<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ApiError(
          HttpStatus.CONFLICT,
          'CONFLICT',
          'You already have a collection with this name',
        );
      }
      throw err;
    }
  }
}
