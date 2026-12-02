import { adminContentCreateSchema } from '@vibe/shared';
import { formToPayload, lines } from './content-form';

function form(entries: [string, string][]): FormData {
  const f = new FormData();
  for (const [k, v] of entries) f.append(k, v);
  return f;
}

const base: [string, string][] = [
  ['slug', 'golden-hour-walk'],
  ['title', 'Golden hour walk'],
  ['summary', 'A soft walking shot at sunset.'],
  ['categorySlug', 'walking'],
  ['difficulty', 'easy'],
  ['tags', 'location:street'],
  ['tags', 'people:solo'],
];

describe('formToPayload', () => {
  it('builds a valid pose payload', () => {
    const payload = formToPayload(
      form([
        ['type', 'pose'],
        ...base,
        ['handsTip', 'Hands in pockets'],
        ['bodyTip', 'Walk slowly'],
        ['gazeTip', 'Look down'],
        ['cameraTip', 'Low angle'],
        ['extraTips', 'Tip one\n\n  Tip two  '],
        ['peopleCount', '1'],
        ['featuredRank', ''],
      ]),
    );
    const parsed = adminContentCreateSchema.parse(payload);
    expect(parsed.type).toBe('pose');
    expect(parsed.tags).toEqual(['location:street', 'people:solo']);
    if (parsed.type === 'pose') expect(parsed.pose.extraTips).toEqual(['Tip one', 'Tip two']);
    expect(parsed.featuredRank).toBeNull();
  });

  it('parses reel shots written one per line', () => {
    const payload = formToPayload(
      form([
        ['type', 'reel'],
        ...base,
        ['hook', 'Wait for it'],
        ['hashtags', '#ootd #reels'],
        ['shots', '2 | Base outfit | eye level\n3 | Spin | low | pan | golden hour'],
      ]),
    );
    const parsed = adminContentCreateSchema.parse(payload);
    if (parsed.type !== 'reel') throw new Error('expected reel');
    expect(parsed.reel.shots).toEqual([
      {
        durationSec: 2,
        description: 'Base outfit',
        cameraAngle: 'eye level',
        movement: null,
        lighting: null,
      },
      {
        durationSec: 3,
        description: 'Spin',
        cameraAngle: 'low',
        movement: 'pan',
        lighting: 'golden hour',
      },
    ]);
    expect(parsed.reel.hashtags).toEqual(['#ootd', '#reels']);
  });

  it('parses outfit items and palette; rejects a bad color', () => {
    const ok = formToPayload(
      form([
        ['type', 'outfit'],
        ...base,
        ['palette', '#E3D7FF, #FFD6E6'],
        ['items', 'top | Lilac knit\nshoes | White sneakers'],
      ]),
    );
    const parsed = adminContentCreateSchema.parse(ok);
    if (parsed.type !== 'outfit') throw new Error('expected outfit');
    expect(parsed.outfit.items).toEqual([
      { kind: 'top', name: 'Lilac knit' },
      { kind: 'shoes', name: 'White sneakers' },
    ]);

    const bad = formToPayload(
      form([['type', 'outfit'], ...base, ['palette', 'purple'], ['items', 'top | Knit']]),
    );
    expect(adminContentCreateSchema.safeParse(bad).success).toBe(false);
  });

  it('lines() drops blank lines', () => {
    expect(lines(' a \n\n b ')).toEqual(['a', 'b']);
  });
});
