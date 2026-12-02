import { cardSubtitle, contentHref, formatSeconds, initials } from './format';

describe('format helpers', () => {
  it('formats durations', () => {
    expect(formatSeconds(14)).toBe('14 s');
    expect(formatSeconds(60)).toBe('1 min');
    expect(formatSeconds(75)).toBe('1 min 15 s');
  });

  it('builds initials from a name or an email', () => {
    expect(initials('Ani Petrosyan', 'a@x.am')).toBe('AP');
    expect(initials(null, 'mamikon@example.com')).toBe('MA');
    expect(initials(null, null)).toBe('✦');
  });

  it('links cards to their detail screen', () => {
    expect(contentHref({ type: 'reel', slug: 'three-looks' })).toEqual({
      pathname: '/reel/[slug]',
      params: { slug: 'three-looks' },
    });
    expect(cardSubtitle({ type: 'pose', category: { slug: 'cafe', name: 'Café' } })).toBe(
      'Pose · Café',
    );
  });
});
