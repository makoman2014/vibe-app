'use client';

import { useActionState } from 'react';
import { login, type LoginState } from './actions';

export default function LoginPage() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <main style={{ maxWidth: 380, margin: '12vh auto', padding: 16 }}>
      <h1>
        VIBE Admin<span style={{ color: 'var(--primary)' }}>✦</span>
      </h1>
      <form action={action} className="card" style={{ display: 'grid', gap: 12 }}>
        <label>
          Email
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        {state.error ? (
          <p role="alert" className="errors" style={{ margin: 0 }}>
            {state.error}
          </p>
        ) : null}
        <button type="submit" disabled={pending}>
          {pending ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  );
}
