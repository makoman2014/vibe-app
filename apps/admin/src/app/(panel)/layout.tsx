import type { MeResponse } from '@vibe/shared';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { api } from '@/lib/api';
import { logout } from '../login/actions';

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const me = await api<MeResponse>('/me');
  if (me.role !== 'editor' && me.role !== 'admin') redirect('/login');
  const isAdmin = me.role === 'admin';

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', minHeight: '100vh' }}>
      <nav
        aria-label="Admin"
        style={{
          background: 'var(--surface)',
          borderRight: '1px solid var(--border)',
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <strong style={{ fontSize: 20 }}>
          VIBE<span style={{ color: 'var(--primary)' }}>✦</span> Admin
        </strong>
        <Link href="/content">Content</Link>
        <Link href="/media">Images</Link>
        <Link href="/feedback">Feedback</Link>
        {isAdmin ? <Link href="/users">Users</Link> : null}
        {isAdmin ? <Link href="/audit">Audit log</Link> : null}
        <div style={{ marginTop: 'auto' }} className="muted">
          {me.email}
          <br />
          {me.role}
        </div>
        <form action={logout}>
          <button className="secondary" type="submit">
            Sign out
          </button>
        </form>
      </nav>
      <main style={{ padding: 24, maxWidth: 1100 }}>{children}</main>
    </div>
  );
}
