import type { Metadata } from 'next';
import { ResetForm } from './ResetForm';

// The token is in the URL: never send it to another site in a Referer header.
export const metadata: Metadata = { title: 'Reset password · VIBE', referrer: 'no-referrer' };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  const value = typeof token === 'string' ? token : '';
  return (
    <main style={{ maxWidth: 380, margin: '12vh auto', padding: 16 }}>
      <h1>
        VIBE<span style={{ color: 'var(--primary)' }}>✦</span>
      </h1>
      <p>Choose a new password for your VIBE account.</p>
      {value ? (
        <ResetForm token={value} />
      ) : (
        <p role="alert" className="errors">
          This reset link is incomplete. Open it again from the email, or request a new one in the
          app.
        </p>
      )}
    </main>
  );
}
