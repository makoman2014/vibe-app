'use client';

import { useActionState } from 'react';
import { resetPassword, type ResetState } from './actions';

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<ResetState, FormData>(resetPassword, {});
  if (state.done) {
    return (
      <div className="card" role="status">
        <p style={{ marginTop: 0 }}>Your password has been changed.</p>
        <p style={{ marginBottom: 0 }}>Open the VIBE app and sign in with the new password.</p>
      </div>
    );
  }
  return (
    <form action={action} className="card" style={{ display: 'grid', gap: 12 }}>
      <input type="hidden" name="token" value={token} />
      <label>
        New password
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          required
        />
      </label>
      <label>
        Repeat new password
        <input
          name="confirm"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          required
        />
      </label>
      {state.error ? (
        <p role="alert" className="errors" style={{ margin: 0 }}>
          {state.error}
        </p>
      ) : null}
      <button type="submit" disabled={pending}>
        {pending ? 'Saving…' : 'Set new password'}
      </button>
    </form>
  );
}
