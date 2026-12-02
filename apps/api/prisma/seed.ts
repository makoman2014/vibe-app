/**
 * VIBE — development/staging seed data.
 *
 * Idempotent: safe to run many times (uses upsert by unique slug).
 * Content here is SAMPLE text for development only. Covers are generated
 * illustrations when image storage is configured (prisma/seed-images.ts),
 * otherwise placeholders (license = "placeholder"). Real content must use
 * owned/licensed media before any public release.
 *
 * Run: npx prisma db seed
 * Never run against production (guarded below).
 */
import { PrismaClient, ContentType, TagGroup, Difficulty, Prisma } from '@prisma/client';
import { seedImages, storageFromEnv } from './seed-images';

const prisma = new PrismaClient();

if (process.env.APP_ENV === 'production') {
  throw new Error('Refusing to seed: APP_ENV=production');
}

const categories: { type: ContentType; slug: string; name: string }[] = [
  // POSE
  { type: 'pose', slug: 'selfie', name: 'Selfie' },
  { type: 'pose', slug: 'full-body', name: 'Full body' },
  { type: 'pose', slug: 'mirror-selfie', name: 'Mirror selfie' },
  { type: 'pose', slug: 'seated', name: 'Seated' },
  { type: 'pose', slug: 'walking', name: 'Walking' },
  { type: 'pose', slug: 'candid', name: 'Candid' },
  // REEL (by goal)
  { type: 'reel', slug: 'outfit', name: 'Outfit' },
  { type: 'reel', slug: 'beauty', name: 'Beauty' },
  { type: 'reel', slug: 'travel', name: 'Travel' },
  { type: 'reel', slug: 'day-in-my-life', name: 'Day in my life' },
  { type: 'reel', slug: 'product-showcase', name: 'Product showcase' },
  // OUTFIT (by style)
  { type: 'outfit', slug: 'casual', name: 'Casual' },
  { type: 'outfit', slug: 'elegant', name: 'Elegant' },
  { type: 'outfit', slug: 'streetwear', name: 'Streetwear' },
  { type: 'outfit', slug: 'minimalist', name: 'Minimalist' },
  { type: 'outfit', slug: 'party', name: 'Party' },
];

const tags: { group: TagGroup; slug: string; name: string }[] = [
  ...['cafe', 'street', 'nature', 'event', 'travel', 'home', 'beach'].map((s) => ({
    group: 'location' as const,
    slug: s,
    name: s.charAt(0).toUpperCase() + s.slice(1),
  })),
  ...['date', 'birthday', 'office', 'concert', 'everyday'].map((s) => ({
    group: 'occasion' as const,
    slug: s,
    name: s.charAt(0).toUpperCase() + s.slice(1),
  })),
  ...['solo', 'couple', 'friends'].map((s) => ({
    group: 'people' as const,
    slug: s,
    name: s.charAt(0).toUpperCase() + s.slice(1),
  })),
  ...['spring', 'summer', 'autumn', 'winter'].map((s) => ({
    group: 'season' as const,
    slug: s,
    name: s.charAt(0).toUpperCase() + s.slice(1),
  })),
  ...['soft', 'bold', 'cozy', 'chic', 'playful'].map((s) => ({
    group: 'vibe' as const,
    slug: s,
    name: s.charAt(0).toUpperCase() + s.slice(1),
  })),
];

type Base = {
  slug: string;
  title: string;
  summary: string;
  category: string;
  tags: string[]; // "group:slug"
  difficulty?: Difficulty;
  featuredRank?: number;
};

const poses: (Base & {
  hands: string;
  body: string;
  gaze: string;
  camera: string;
  extra?: string[];
  people?: number;
})[] = [
  {
    slug: 'cafe-cup-glance',
    title: 'Cup and window glance',
    category: 'seated',
    summary: 'A relaxed café shot holding your cup and looking out of the window.',
    tags: ['location:cafe', 'people:solo', 'vibe:cozy'],
    difficulty: 'easy',
    featuredRank: 1,
    hands: 'Hold the cup with both hands near your chin.',
    body: 'Sit at a slight angle to the table, shoulders relaxed.',
    gaze: 'Look out of the window, not at the camera.',
    camera: 'Shoot from across the table at eye level, window light on your face.',
    extra: ['Take a burst of 5–10 shots and pick the most natural one.'],
  },
  {
    slug: 'street-walk-away',
    title: 'Walk away, look back',
    category: 'walking',
    summary: 'Walk away from the camera and look back over your shoulder.',
    tags: ['location:street', 'people:solo', 'vibe:chic'],
    difficulty: 'easy',
    featuredRank: 2,
    hands: 'Let one arm swing naturally, the other can hold a bag strap.',
    body: 'Take slow, long steps; keep your back straight.',
    gaze: 'Turn your head over the shoulder toward the camera.',
    camera: 'Low angle, about hip height, 3–4 meters behind you.',
  },
  {
    slug: 'mirror-phone-cover',
    title: 'Half-covered mirror selfie',
    category: 'mirror-selfie',
    summary: 'A full-length mirror selfie with the phone covering part of your face.',
    tags: ['location:home', 'people:solo', 'vibe:playful'],
    difficulty: 'easy',
    hands: 'Hold the phone at chest height, free hand on the hip.',
    body: 'Shift weight onto one leg, cross the other slightly in front.',
    gaze: 'Look at the phone screen.',
    camera: 'Phone camera in the mirror, tilt it slightly down to lengthen legs.',
  },
  {
    slug: 'nature-sit-grass',
    title: 'Sitting in the grass',
    category: 'seated',
    summary: 'A soft outdoor portrait sitting on grass with knees up.',
    tags: ['location:nature', 'people:solo', 'vibe:soft', 'season:summer'],
    difficulty: 'easy',
    hands: 'Wrap your arms loosely around your knees.',
    body: 'Lean slightly forward, chin down a little.',
    gaze: 'Look past the camera, then try one shot straight into it.',
    camera: 'Crouch to your eye level, sun behind you for a glow.',
  },
  {
    slug: 'friends-laugh-candid',
    title: 'Laughing together',
    category: 'candid',
    summary: 'A candid group shot while sharing a joke.',
    tags: ['location:event', 'people:friends', 'vibe:playful'],
    difficulty: 'medium',
    hands: 'Hands on each other’s shoulders or covering a laugh.',
    body: 'Stand close, slightly turned toward each other.',
    gaze: 'Look at each other, not the camera.',
    camera: 'Shoot in burst mode from a little above eye level.',
    people: 3,
  },
  {
    slug: 'couple-forehead-touch',
    title: 'Forehead touch',
    category: 'full-body',
    summary: 'A close, calm couple pose with foreheads touching.',
    tags: ['location:street', 'people:couple', 'occasion:date', 'vibe:soft'],
    difficulty: 'easy',
    hands: 'Hold hands between you or rest hands on the partner’s waist.',
    body: 'Stand face to face, lean in gently.',
    gaze: 'Eyes closed or looking down.',
    camera: 'Side view, waist height, plenty of background around you.',
    people: 2,
  },
];

const reels: (Base & {
  hook: string;
  captions: string[];
  hashtags: string[];
  audioTip?: string;
  shots: {
    description: string;
    cameraAngle?: string;
    movement?: string;
    lighting?: string;
    durationSec: number;
  }[];
})[] = [
  {
    slug: 'get-ready-with-me-3-looks',
    title: '1 base, 3 looks',
    category: 'outfit',
    summary: 'Show how one basic piece turns into three different outfits.',
    tags: ['vibe:chic', 'occasion:everyday'],
    difficulty: 'easy',
    featuredRank: 3,
    hook: 'One white tee, three completely different vibes.',
    captions: ['Which one is your vibe: 1, 2 or 3?', 'Same tee, new energy.'],
    hashtags: ['#ootd', '#styling', '#capsulewardrobe'],
    audioTip: 'Use a trending beat with 3 clear drops for the transitions.',
    shots: [
      {
        description: 'Hold up the white tee to the camera.',
        cameraAngle: 'Front, chest height',
        movement: 'Static',
        durationSec: 2,
      },
      {
        description: 'Jump or spin — transition to look 1 (casual).',
        cameraAngle: 'Full body',
        movement: 'Cut on the beat',
        durationSec: 3,
      },
      {
        description: 'Transition to look 2 (office).',
        cameraAngle: 'Full body',
        movement: 'Cut on the beat',
        durationSec: 3,
      },
      {
        description: 'Transition to look 3 (party).',
        cameraAngle: 'Full body',
        movement: 'Cut on the beat',
        durationSec: 3,
      },
      { description: 'All three side by side (split screen) with the question.', durationSec: 3 },
    ],
  },
  {
    slug: 'cozy-sunday-day-in-my-life',
    title: 'Cozy Sunday',
    category: 'day-in-my-life',
    summary: 'A calm, aesthetic Sunday told in six short clips.',
    tags: ['vibe:cozy', 'location:home'],
    difficulty: 'easy',
    hook: 'POV: the slowest Sunday of the month.',
    captions: ['Slow days are productive too.', 'Save this for your next lazy Sunday.'],
    hashtags: ['#dayinmylife', '#slowliving', '#sundayvibes'],
    shots: [
      {
        description: 'Curtains opening, morning light.',
        cameraAngle: 'From the bed',
        lighting: 'Natural morning light',
        durationSec: 2,
      },
      { description: 'Coffee being poured.', cameraAngle: 'Close-up, top-down', durationSec: 2 },
      { description: 'Hands flipping pages of a book.', cameraAngle: 'Close-up', durationSec: 2 },
      {
        description: 'Walk outside, feet on the pavement.',
        cameraAngle: 'Low angle',
        movement: 'Follow',
        durationSec: 3,
      },
      {
        description: 'Cooking dinner, steam from the pan.',
        cameraAngle: 'Side',
        lighting: 'Warm kitchen light',
        durationSec: 3,
      },
      {
        description: 'Candle lit, lights off.',
        cameraAngle: 'Close-up',
        lighting: 'Candlelight',
        durationSec: 2,
      },
    ],
  },
  {
    slug: 'product-unbox-3-angles',
    title: 'Unbox in 3 angles',
    category: 'product-showcase',
    summary: 'A clean product reveal for a small brand, shot on a phone.',
    tags: ['vibe:bold'],
    difficulty: 'medium',
    hook: 'Wait for the last shot.',
    captions: ['Handmade, small batch.', 'Link in bio.'],
    hashtags: ['#smallbusiness', '#unboxing', '#productvideo'],
    shots: [
      {
        description: 'Closed box on a plain background.',
        cameraAngle: 'Top-down',
        lighting: 'Soft window light',
        durationSec: 2,
      },
      {
        description: 'Hands opening the box.',
        cameraAngle: '45°',
        movement: 'Slow push-in',
        durationSec: 3,
      },
      { description: 'Product lifted out and turned.', cameraAngle: 'Eye level', durationSec: 3 },
      { description: 'Product in use / worn.', cameraAngle: 'Medium shot', durationSec: 3 },
    ],
  },
];

const outfits: (Base & {
  palette: string[];
  accessories: string[];
  stylingTip?: string;
  items: { kind: string; name: string }[];
})[] = [
  {
    slug: 'soft-lavender-date',
    title: 'Soft lavender date look',
    category: 'elegant',
    summary: 'A light, romantic outfit for a dinner or café date.',
    tags: ['occasion:date', 'vibe:soft', 'season:spring'],
    featuredRank: 4,
    palette: ['#E8DFF5', '#FCE1E4', '#FFF8F0'],
    accessories: ['Thin gold necklace', 'Small shoulder bag', 'Pearl earrings'],
    stylingTip: 'Keep makeup natural so the colors stay soft.',
    items: [
      { kind: 'top', name: 'Lavender knit cardigan' },
      { kind: 'bottom', name: 'Cream satin midi skirt' },
      { kind: 'shoes', name: 'White ballet flats' },
    ],
  },
  {
    slug: 'street-concert-night',
    title: 'Concert night streetwear',
    category: 'streetwear',
    summary: 'Comfortable and bold for a concert or night out.',
    tags: ['occasion:concert', 'vibe:bold'],
    palette: ['#2B2B2B', '#FFFFFF', '#C8A2C8'],
    accessories: ['Crossbody bag', 'Silver rings', 'Cap'],
    items: [
      { kind: 'top', name: 'Oversized graphic tee' },
      { kind: 'bottom', name: 'Black cargo pants' },
      { kind: 'shoes', name: 'Chunky sneakers' },
      { kind: 'outerwear', name: 'Cropped bomber jacket' },
    ],
  },
  {
    slug: 'minimal-office-monday',
    title: 'Minimal office Monday',
    category: 'minimalist',
    summary: 'A clean, confident look for the office.',
    tags: ['occasion:office', 'vibe:chic', 'season:autumn'],
    palette: ['#F5F0E8', '#3A3A3A', '#BFA6A0'],
    accessories: ['Leather tote', 'Simple watch'],
    items: [
      { kind: 'top', name: 'Cream fitted turtleneck' },
      { kind: 'bottom', name: 'Charcoal wide-leg trousers' },
      { kind: 'shoes', name: 'Loafers' },
      { kind: 'outerwear', name: 'Long camel coat' },
    ],
  },
];

async function main() {
  // Categories
  const categoryIds = new Map<string, string>();
  for (const [i, c] of categories.entries()) {
    const row = await prisma.category.upsert({
      where: { contentType_slug: { contentType: c.type, slug: c.slug } },
      update: { name: c.name, position: i },
      create: { contentType: c.type, slug: c.slug, name: c.name, position: i },
    });
    categoryIds.set(`${c.type}:${c.slug}`, row.id);
  }

  // Tags
  const tagIds = new Map<string, string>();
  for (const t of tags) {
    const row = await prisma.tag.upsert({
      where: { group_slug: { group: t.group, slug: t.slug } },
      update: { name: t.name },
      create: t,
    });
    tagIds.set(`${t.group}:${t.slug}`, row.id);
  }

  const publishedAt = new Date('2026-12-01T09:00:00Z');

  // Cover per item: the image made by seed-images.ts if it exists, else a placeholder.
  async function placeholderCover(slug: string) {
    const made = await prisma.mediaAsset.findUnique({ where: { storageKey: `seed/${slug}.jpg` } });
    if (made) return made;
    return prisma.mediaAsset.upsert({
      where: { storageKey: `placeholders/${slug}.webp` },
      update: {},
      create: {
        storageKey: `placeholders/${slug}.webp`,
        mimeType: 'image/webp',
        sizeBytes: 1,
        width: 1080,
        height: 1350,
        altText: `Placeholder for ${slug}`,
        source: 'seed',
        license: 'placeholder',
      },
    });
  }

  async function upsertBase(type: ContentType, b: Base, detail: Prisma.ContentItemCreateInput) {
    const categoryId = categoryIds.get(`${type}:${b.category}`);
    if (!categoryId) throw new Error(`Unknown category ${type}:${b.category}`);
    const cover = await placeholderCover(b.slug);
    const tagLinks = b.tags.map((t) => {
      const id = tagIds.get(t);
      if (!id) throw new Error(`Unknown tag ${t}`);
      return { tagId: id };
    });

    // Delete + recreate keeps the seed idempotent including nested details.
    await prisma.contentItem.deleteMany({ where: { slug: b.slug } });
    return prisma.contentItem.create({
      data: {
        ...detail,
        type,
        slug: b.slug,
        title: b.title,
        summary: b.summary,
        status: 'published',
        publishedAt,
        difficulty: b.difficulty,
        featuredRank: b.featuredRank,
        category: { connect: { id: categoryId } },
        cover: { connect: { id: cover.id } },
        tags: { create: tagLinks },
        media: { create: [{ mediaId: cover.id, position: 0 }] },
      },
    });
  }

  for (const p of poses) {
    await upsertBase('pose', p, {
      pose: {
        create: {
          handsTip: p.hands,
          bodyTip: p.body,
          gazeTip: p.gaze,
          cameraTip: p.camera,
          extraTips: p.extra ?? [],
          peopleCount: p.people ?? 1,
        },
      },
    } as Prisma.ContentItemCreateInput);
  }

  for (const r of reels) {
    await upsertBase('reel', r, {
      reel: {
        create: {
          hook: r.hook,
          totalDurationSec: r.shots.reduce((s, x) => s + x.durationSec, 0),
          audioTip: r.audioTip,
          captions: r.captions,
          hashtags: r.hashtags,
          shots: { create: r.shots.map((s, i) => ({ ...s, position: i + 1 })) },
        },
      },
    } as Prisma.ContentItemCreateInput);
  }

  for (const o of outfits) {
    await upsertBase('outfit', o, {
      outfit: {
        create: {
          palette: o.palette,
          accessories: o.accessories,
          stylingTip: o.stylingTip,
          items: { create: o.items.map((it, i) => ({ ...it, position: i + 1 })) },
        },
      },
    } as Prisma.ContentItemCreateInput);
  }

  // Related content: the date outfit links to the couple pose.
  const [date, couple] = await Promise.all([
    prisma.contentItem.findUnique({ where: { slug: 'soft-lavender-date' } }),
    prisma.contentItem.findUnique({ where: { slug: 'couple-forehead-touch' } }),
  ]);
  if (date && couple) {
    await prisma.contentRelation.upsert({
      where: { fromId_toId: { fromId: date.id, toId: couple.id } },
      update: {},
      create: { fromId: date.id, toId: couple.id },
    });
  }

  const storage = storageFromEnv();
  if (storage) {
    const n = await seedImages(prisma, storage);
    console.log(`Cover images generated: ${n}`);
  } else {
    console.log('Cover images skipped: image storage is not configured (see .env.example)');
  }

  const counts = await prisma.contentItem.groupBy({ by: ['type'], _count: true });
  console.log('Seed complete:', counts.map((c) => `${c.type}=${c._count}`).join(', '));
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
