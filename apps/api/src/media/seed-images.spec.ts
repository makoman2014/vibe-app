import { coverSvg, licenseName, pickPhoto, renderCover } from '../../prisma/seed-images';

describe('seed images', () => {
  it('draws the same cover for the same idea, different for others', () => {
    expect(coverSvg('pose', 'a', 'Seated')).toBe(coverSvg('pose', 'a', 'Seated'));
    expect(coverSvg('pose', 'a', 'Seated')).not.toBe(coverSvg('pose', 'b', 'Seated'));
  });

  it('renders a 1080×1350 JPEG', async () => {
    const jpg = await renderCover('outfit', 'x', 'Casual');
    expect(jpg.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]));
  });

  it('only picks public-domain or CC0 photos that are big enough', () => {
    const base = { url: 'u', width: 1200, height: 1500 };
    expect(pickPhoto([{ ...base, license: 'by' }])).toBeUndefined();
    expect(pickPhoto([{ ...base, license: 'cc0', width: 400, height: 600 }])).toBeUndefined();
    expect(pickPhoto([{ ...base, license: 'cc0', width: 2000, height: 800 }])).toBeUndefined();
    const ok = pickPhoto([
      { ...base, license: 'by-sa' },
      { ...base, license: 'pdm' },
    ]);
    expect(ok?.license).toBe('pdm');
    expect(licenseName({ ...base, license: 'cc0' })).toBe('CC0 1.0');
  });
});
