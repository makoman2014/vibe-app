import { CONTENT_TYPES, colors } from '@vibe/shared';

export default function AdminHome() {
  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: '48px 24px' }}>
      <h1 style={{ fontSize: 32, margin: 0 }}>
        VIBE Admin<span style={{ color: colors.primary }}>✦</span>
      </h1>
      <p style={{ color: colors.textMuted }}>
        Content management arrives in Phase 8. Sign-in with the admin role is required.
      </p>
      <ul>
        {CONTENT_TYPES.map((type) => (
          <li key={type}>{type}</li>
        ))}
      </ul>
    </main>
  );
}
