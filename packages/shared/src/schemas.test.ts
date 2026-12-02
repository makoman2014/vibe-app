import { registerSchema, preferencesSchema, cursorPageQuerySchema } from './schemas';

describe('registerSchema', () => {
  const valid = {
    email: '  Ani@Example.com ',
    password: 'longenough',
    ageConfirmed: true,
    termsAccepted: true,
  };

  it('normalizes email to trimmed lowercase', () => {
    expect(registerSchema.parse(valid).email).toBe('ani@example.com');
  });

  it('rejects short passwords', () => {
    expect(registerSchema.safeParse({ ...valid, password: 'short' }).success).toBe(false);
  });

  it('requires age confirmation and terms', () => {
    expect(registerSchema.safeParse({ ...valid, ageConfirmed: false }).success).toBe(false);
    expect(registerSchema.safeParse({ ...valid, termsAccepted: false }).success).toBe(false);
  });
});

describe('preferencesSchema', () => {
  it('accepts known interests and rejects unknown ones', () => {
    expect(preferencesSchema.safeParse({ interests: ['photos'], goal: 'make_reel' }).success).toBe(
      true,
    );
    expect(preferencesSchema.safeParse({ interests: ['cooking'], goal: null }).success).toBe(false);
  });
});

describe('cursorPageQuerySchema', () => {
  it('defaults limit to 20 and caps at 50', () => {
    expect(cursorPageQuerySchema.parse({}).limit).toBe(20);
    expect(cursorPageQuerySchema.safeParse({ limit: '51' }).success).toBe(false);
  });
});
