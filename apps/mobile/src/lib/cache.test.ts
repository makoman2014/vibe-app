import { patchCards } from './cache';

const card = (id: string, isSaved = false) => ({
  id,
  slug: `s-${id}`,
  type: 'pose',
  title: id,
  isSaved,
});

describe('patchCards', () => {
  it('patches matching cards in nested pages and keeps other branches identical', () => {
    const other = { items: [card('b')], nextCursor: null };
    const data = {
      pages: [{ items: [card('a'), card('c')], nextCursor: 'x' }, other],
      pageParams: [undefined, 'x'],
    };
    const out = patchCards(data, 'a', { isSaved: true });
    expect(out.pages[0]!.items[0]!.isSaved).toBe(true);
    expect(out.pages[0]!.items[1]).toBe(data.pages[0]!.items[1]);
    expect(out.pages[1]).toBe(other);
    expect(data.pages[0]!.items[0]!.isSaved).toBe(false);
  });

  it('patches a detail and the same card inside its related list', () => {
    const detail = { ...card('a'), related: [card('a'), card('z')], media: [] };
    const out = patchCards(detail, 'a', { myReaction: 'up' });
    expect(out).toMatchObject({ myReaction: 'up', related: [{ myReaction: 'up' }, { id: 'z' }] });
  });

  it('returns the same object when nothing matches', () => {
    const data = { forYou: [card('a')], sections: [] };
    expect(patchCards(data, 'missing', { isSaved: true })).toBe(data);
  });
});
