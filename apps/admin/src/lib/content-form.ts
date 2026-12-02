import type { AdminContentFull, ContentType } from '@vibe/shared';

/** Splits a textarea into non-empty trimmed lines. */
export function lines(value: FormDataEntryValue | null): string[] {
  return String(value ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}

function optional(value: FormDataEntryValue | null): string | null {
  const v = String(value ?? '').trim();
  return v === '' ? null : v;
}

function int(value: FormDataEntryValue | null): number | null {
  const v = String(value ?? '').trim();
  if (v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
}

/** Turns the editor form into the API payload (validated afterwards with the shared schema). */
export function formToPayload(form: FormData): Record<string, unknown> {
  const type = String(form.get('type')) as ContentType;
  const base = {
    type,
    slug: String(form.get('slug') ?? ''),
    title: String(form.get('title') ?? ''),
    summary: String(form.get('summary') ?? ''),
    categorySlug: String(form.get('categorySlug') ?? ''),
    difficulty: optional(form.get('difficulty')),
    isPremium: form.get('isPremium') === 'on',
    featuredRank: int(form.get('featuredRank')),
    coverMediaId: optional(form.get('coverMediaId')),
    mediaIds: form.getAll('mediaIds').map(String).filter(Boolean),
    tags: form.getAll('tags').map(String),
    relatedIds: form.getAll('relatedIds').map(String).filter(Boolean),
  };

  if (type === 'pose') {
    return {
      ...base,
      pose: {
        handsTip: String(form.get('handsTip') ?? ''),
        bodyTip: String(form.get('bodyTip') ?? ''),
        gazeTip: String(form.get('gazeTip') ?? ''),
        cameraTip: String(form.get('cameraTip') ?? ''),
        extraTips: lines(form.get('extraTips')),
        peopleCount: int(form.get('peopleCount')) ?? 1,
      },
    };
  }
  if (type === 'reel') {
    return {
      ...base,
      reel: {
        hook: String(form.get('hook') ?? ''),
        audioTip: optional(form.get('audioTip')),
        captions: lines(form.get('captions')),
        hashtags: String(form.get('hashtags') ?? '')
          .split(/[\s,]+/)
          .filter(Boolean),
        // One shot per line: seconds | description | camera angle | movement | lighting
        shots: lines(form.get('shots')).map((line) => {
          const [sec, description, cameraAngle, movement, lighting] = line
            .split('|')
            .map((p) => p.trim());
          return {
            durationSec: Number(sec),
            description: description ?? '',
            cameraAngle: cameraAngle || null,
            movement: movement || null,
            lighting: lighting || null,
          };
        }),
      },
    };
  }
  return {
    ...base,
    outfit: {
      palette: String(form.get('palette') ?? '')
        .split(/[\s,]+/)
        .filter(Boolean),
      accessories: lines(form.get('accessories')),
      stylingTip: optional(form.get('stylingTip')),
      // One item per line: kind | name
      items: lines(form.get('items')).map((line) => {
        const [kind, ...rest] = line.split('|').map((p) => p.trim());
        return { kind: kind ?? '', name: rest.join(' | ') };
      }),
    },
  };
}

/** The reverse: existing content → default values for the form fields. */
export function contentToDefaults(c: AdminContentFull | undefined) {
  return {
    slug: c?.slug ?? '',
    title: c?.title ?? '',
    summary: c?.summary ?? '',
    categorySlug: c?.category.slug ?? '',
    difficulty: c?.difficulty ?? '',
    isPremium: c?.isPremium ?? false,
    featuredRank: c?.featuredRank?.toString() ?? '',
    coverMediaId: c?.coverMediaId ?? '',
    tags: new Set(c?.tags.map((t) => `${t.group}:${t.slug}`) ?? []),
    mediaIds: c?.mediaIds ?? [],
    relatedIds: c?.relatedIds ?? [],
    handsTip: c?.pose?.handsTip ?? '',
    bodyTip: c?.pose?.bodyTip ?? '',
    gazeTip: c?.pose?.gazeTip ?? '',
    cameraTip: c?.pose?.cameraTip ?? '',
    extraTips: c?.pose?.extraTips.join('\n') ?? '',
    peopleCount: c?.pose?.peopleCount?.toString() ?? '1',
    hook: c?.reel?.hook ?? '',
    audioTip: c?.reel?.audioTip ?? '',
    captions: c?.reel?.captions.join('\n') ?? '',
    hashtags: c?.reel?.hashtags.join(' ') ?? '',
    shots:
      c?.reel?.shots
        .map((s) =>
          [s.durationSec, s.description, s.cameraAngle ?? '', s.movement ?? '', s.lighting ?? '']
            .join(' | ')
            .replace(/( \| )+$/, ''),
        )
        .join('\n') ?? '',
    palette: c?.outfit?.palette.join(', ') ?? '',
    accessories: c?.outfit?.accessories.join('\n') ?? '',
    stylingTip: c?.outfit?.stylingTip ?? '',
    items: c?.outfit?.items.map((i) => `${i.kind} | ${i.name}`).join('\n') ?? '',
  };
}
