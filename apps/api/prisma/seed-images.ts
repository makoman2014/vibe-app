/**
 * Cover images for the sample ideas, so the app shows real images in development.
 *
 * - Default: generated illustrations (original artwork made by this script,
 *   license "owned"), no internet needed.
 * - `--photos`: real photos from Openverse (openverse.org), only Public Domain /
 *   CC0, with source, author and license stored for each image. Needs internet.
 *   An image that cannot be fetched keeps its generated cover.
 *
 * Images are stored with the configured storage (STORAGE_DRIVER=local or R2) under
 * seed/<slug>.jpg and set as the idea's cover. Never runs with APP_ENV=production.
 *
 * Run: pnpm --filter @vibe/api db:images [--photos]
 * (`pnpm db:seed` also runs the generated covers when storage is configured.)
 */
import { ConfigService } from '@nestjs/config';
import { PrismaClient, type ContentType } from '@prisma/client';
import sharp from 'sharp';
import { validateEnv } from '../src/config/env';
import { StorageService } from '../src/media/storage.service';

const WIDTH = 1080;
const HEIGHT = 1350;

const PALETTE: Record<ContentType, { from: string; to: string; accent: string; ink: string }> = {
  pose: { from: '#E3D7FF', to: '#B8A4FF', accent: '#6B3FD4', ink: '#2B1D52' },
  reel: { from: '#FFD6E6', to: '#FF6FA8', accent: '#C2185B', ink: '#4A0F2A' },
  outfit: { from: '#FFE1CC', to: '#FF9F43', accent: '#B85A00', ink: '#4A2600' },
  beauty: { from: '#D4F5E9', to: '#4FD1A5', accent: '#0E7A57', ink: '#0B3D2E' },
};

/** Simple line icon per type, drawn in a 400×400 box. */
const ICON: Record<ContentType, string> = {
  // Camera
  pose: `<rect x="40" y="110" width="320" height="220" rx="40"/>
    <path d="M140 110 l30 -45 h60 l30 45"/>
    <circle cx="200" cy="220" r="70"/><circle cx="200" cy="220" r="30"/>
    <circle cx="310" cy="155" r="10" fill="currentColor"/>`,
  // Phone with play button
  reel: `<rect x="110" y="30" width="180" height="340" rx="34"/>
    <path d="M175 160 l70 40 l-70 40 z" fill="currentColor"/>
    <path d="M170 60 h60"/>`,
  // Hanger
  outfit: `<path d="M200 60 a32 32 0 1 1 32 32 c-18 0 -32 14 -32 32 v18"/>
    <path d="M200 142 L40 290 h320 Z"/>`,
  // Sparkle
  beauty: `<path d="M200 40 C215 150 250 185 360 200 C250 215 215 250 200 360 C185 250 150 215 40 200 C150 185 185 150 200 40 Z"/>`,
};

/** Deterministic pseudo-random numbers from the slug, so covers never change between runs. */
function rng(seed: string): () => number {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 10_000) / 10_000;
  };
}

/** The category name is shown by the app next to the image, so the art has no text. */
export function coverSvg(type: ContentType, slug: string, label: string): string {
  const p = PALETTE[type];
  const r = rng(`${slug}:${label}`);
  const blobs = Array.from({ length: 5 }, () => {
    const cx = Math.round(r() * WIDTH);
    const cy = Math.round(r() * HEIGHT);
    const rad = Math.round(140 + r() * 260);
    const op = (0.18 + r() * 0.25).toFixed(2);
    return `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="#FFFFFF" opacity="${op}"/>`;
  }).join('');
  const angle = Math.round(r() * 30 - 15);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.from}"/><stop offset="1" stop-color="${p.to}"/>
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#g)"/>
  ${blobs}
  <g transform="translate(${WIDTH / 2 - 260} ${HEIGHT / 2 - 330}) rotate(${angle} 260 260) scale(1.3)"
     fill="none" stroke="${p.ink}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"
     color="${p.ink}" opacity="0.85">${ICON[type]}</g>
</svg>`;
}

export async function renderCover(type: ContentType, slug: string, label: string): Promise<Buffer> {
  return sharp(Buffer.from(coverSvg(type, slug, label)))
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
}

// ───────────── real photos (opt-in) ─────────────

/** Search words per idea for Openverse. */
const PHOTO_QUERIES: Record<string, string> = {
  'cafe-cup-glance': 'woman coffee cup cafe window',
  'street-walk-away': 'woman walking city street',
  'mirror-phone-cover': 'mirror selfie phone',
  'nature-sit-grass': 'woman sitting grass park',
  'friends-laugh-candid': 'friends laughing together',
  'couple-forehead-touch': 'couple portrait',
  'get-ready-with-me-3-looks': 'fashion outfit woman',
  'cozy-sunday-day-in-my-life': 'cozy morning coffee home',
  'product-unbox-3-angles': 'product flat lay',
  'soft-lavender-date': 'lavender dress',
  'street-concert-night': 'street style night',
  'minimal-office-monday': 'minimalist outfit office',
};

/** Only licenses that allow any use without conditions. */
const FREE_LICENSES = new Set(['cc0', 'pdm']);

export interface OpenverseResult {
  url: string;
  foreign_landing_url?: string;
  creator?: string | null;
  license: string;
  license_version?: string | null;
  title?: string | null;
  width?: number | null;
  height?: number | null;
}

/** Picks the first public-domain/CC0 photo that is big enough and portrait-ish. */
export function pickPhoto(results: OpenverseResult[]): OpenverseResult | undefined {
  return results.find(
    (r) =>
      FREE_LICENSES.has(r.license) &&
      (r.width ?? 0) >= 800 &&
      (r.height ?? 0) >= (r.width ?? 0) * 0.75,
  );
}

export function licenseName(r: OpenverseResult): string {
  return r.license === 'cc0' ? 'CC0 1.0' : 'Public Domain Mark 1.0';
}

async function fetchPhoto(slug: string): Promise<{ image: Buffer; meta: OpenverseResult } | null> {
  const q = PHOTO_QUERIES[slug];
  if (!q) return null;
  const api = new URL('https://api.openverse.org/v1/images/');
  api.searchParams.set('q', q);
  api.searchParams.set('license', 'cc0,pdm');
  api.searchParams.set('page_size', '20');
  const res = await fetch(api, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Openverse answered ${res.status}`);
  const { results } = (await res.json()) as { results: OpenverseResult[] };
  const meta = pickPhoto(results);
  if (!meta) return null;
  const img = await fetch(meta.url);
  if (!img.ok) throw new Error(`Image download answered ${img.status}`);
  const image = await sharp(Buffer.from(await img.arrayBuffer()))
    .rotate()
    .resize(WIDTH, HEIGHT, { fit: 'cover', position: 'attention' })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
  return { image, meta };
}

// ───────────── main ─────────────

export function storageFromEnv(): StorageService | null {
  try {
    const storage = new StorageService(new ConfigService(validateEnv(process.env)) as never);
    return storage.isConfigured ? storage : null;
  } catch (err) {
    console.warn(`Images skipped: ${(err as Error).message.split('\n')[0]}`);
    return null;
  }
}

export async function seedImages(
  prisma: PrismaClient,
  storage: StorageService,
  opts: { photos?: boolean } = {},
): Promise<number> {
  const items = await prisma.contentItem.findMany({
    select: {
      id: true,
      slug: true,
      type: true,
      category: { select: { name: true } },
      cover: { select: { id: true, storageKey: true, license: true, source: true } },
    },
  });
  let done = 0;
  for (const item of items) {
    // Only ideas from the seed (no admin-made content) and only once, unless --photos.
    const hasSeedCover = item.cover?.storageKey === `seed/${item.slug}.jpg`;
    const isPlaceholder = item.cover?.license === 'placeholder';
    if (!isPlaceholder && !(opts.photos && hasSeedCover && item.cover?.source === 'generated')) {
      continue;
    }

    let image: Buffer | null = null;
    let rights = { source: 'generated', license: 'owned', credit: 'VIBE (generated illustration)' };
    if (opts.photos) {
      try {
        const photo = await fetchPhoto(item.slug);
        if (photo) {
          image = photo.image;
          rights = {
            source: photo.meta.foreign_landing_url ?? photo.meta.url,
            license: licenseName(photo.meta),
            credit: photo.meta.creator ? `Photo: ${photo.meta.creator}` : 'Photo: unknown author',
          };
        } else {
          console.warn(`No public-domain photo found for ${item.slug}; keeping the illustration`);
        }
      } catch (err) {
        console.warn(
          `Photo for ${item.slug} failed (${(err as Error).message}); keeping the illustration`,
        );
      }
    }
    if (!image) {
      if (hasSeedCover && !isPlaceholder) continue; // illustration already there
      image = await renderCover(item.type, item.slug, item.category.name);
    }

    const key = `seed/${item.slug}.jpg`;
    await storage.putObject(key, image, 'image/jpeg');
    const asset = await prisma.mediaAsset.upsert({
      where: { storageKey: key },
      update: { sizeBytes: image.length, ...rights },
      create: {
        storageKey: key,
        mimeType: 'image/jpeg',
        sizeBytes: image.length,
        width: WIDTH,
        height: HEIGHT,
        altText: `${item.category.name} idea`,
        ...rights,
      },
    });
    const oldCoverId = item.cover?.id;
    await prisma.$transaction([
      prisma.contentItem.update({ where: { id: item.id }, data: { coverMediaId: asset.id } }),
      prisma.contentMedia.deleteMany({ where: { contentId: item.id, position: 0 } }),
      prisma.contentMedia.create({ data: { contentId: item.id, mediaId: asset.id, position: 0 } }),
    ]);
    if (oldCoverId && oldCoverId !== asset.id && isPlaceholder) {
      // Remove the placeholder if nothing else uses it.
      await prisma.mediaAsset
        .deleteMany({ where: { id: oldCoverId, usedIn: { none: {} }, coverOf: { none: {} } } })
        .catch(() => undefined);
    }
    done += 1;
  }
  return done;
}

async function main(): Promise<void> {
  if (process.env.APP_ENV === 'production') throw new Error('Refusing to run: APP_ENV=production');
  const storage = storageFromEnv();
  if (!storage) {
    throw new Error(
      'Image storage is not configured. Locally set STORAGE_DRIVER=local and CDN_BASE_URL ' +
        '(see apps/api/.env.example).',
    );
  }
  const prisma = new PrismaClient();
  try {
    const n = await seedImages(prisma, storage, { photos: process.argv.includes('--photos') });
    console.log(`Cover images updated: ${n}`);
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  });
}
