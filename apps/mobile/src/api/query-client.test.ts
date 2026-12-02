import { persistDehydrateOptions } from './query-client';

const q = (key: string, status = 'success') => ({ queryKey: [key], state: { status } });

describe('persisted query cache', () => {
  it('keeps public content on the device but not the user’s own lists', () => {
    const keep = persistDehydrateOptions.shouldDehydrateQuery;
    expect(keep(q('home'))).toBe(true);
    expect(keep(q('detail'))).toBe(true);
    expect(keep(q('saves'))).toBe(false);
    expect(keep(q('collections'))).toBe(false);
    expect(keep(q('collection'))).toBe(false);
    expect(keep(q('home', 'error'))).toBe(false);
  });
});
