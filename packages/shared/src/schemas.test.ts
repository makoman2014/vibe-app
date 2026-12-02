import {
  cursorPageQuerySchema,
  forgotPasswordSchema,
  preferencesSchema,
  refreshSchema,
  registerSchema,
  resetPasswordSchema,
  updateMeSchema,
} from './schemas';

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

describe('auth and profile schemas', () => {
  it('deduplicates interests', () => {
    const parsed = preferencesSchema.parse({
      interests: ['photos', 'photos', 'video'],
      goal: null,
    });
    expect(parsed.interests).toEqual(['photos', 'video']);
  });

  it('rejects too-short refresh and reset tokens', () => {
    expect(refreshSchema.safeParse({ refreshToken: 'abc' }).success).toBe(false);
    expect(resetPasswordSchema.safeParse({ token: 'abc', password: 'longenough' }).success).toBe(
      false,
    );
  });

  it('updateMeSchema rejects unknown fields such as role', () => {
    expect(updateMeSchema.safeParse({ role: 'admin' }).success).toBe(false);
    expect(updateMeSchema.safeParse({ displayName: 'Ani', locale: 'hy' }).success).toBe(true);
  });

  it('forgotPasswordSchema normalizes the email', () => {
    expect(forgotPasswordSchema.parse({ email: ' A@B.CO ' }).email).toBe('a@b.co');
  });
});
