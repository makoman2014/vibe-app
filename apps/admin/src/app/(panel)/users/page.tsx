import type { AdminUserRow, MeResponse } from '@vibe/shared';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { api } from '@/lib/api';

async function changeRole(form: FormData) {
  'use server';
  await api(`/admin/users/${String(form.get('id'))}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role: String(form.get('role')) }),
  });
  revalidatePath('/users');
}

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const me = await api<MeResponse>('/me');
  if (me.role !== 'admin') redirect('/content');
  const { q } = await searchParams;
  const { items } = await api<{ items: AdminUserRow[] }>(
    `/admin/users${q ? `?q=${encodeURIComponent(q)}` : ''}`,
  );
  return (
    <>
      <h1>Users</h1>
      <form className="row" style={{ marginBottom: 12 }}>
        <input name="q" placeholder="Search by email" defaultValue={q ?? ''} />
        <button className="secondary" type="submit">
          Search
        </button>
      </form>
      <table>
        <thead>
          <tr>
            <th>Email</th>
            <th>Joined</th>
            <th>Last sign-in</th>
            <th>Role</th>
          </tr>
        </thead>
        <tbody>
          {items.map((u) => (
            <tr key={u.id}>
              <td>
                {u.email ?? '—'}
                {u.displayName ? <div className="muted">{u.displayName}</div> : null}
              </td>
              <td className="muted">{new Date(u.createdAt).toLocaleDateString()}</td>
              <td className="muted">
                {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : '—'}
              </td>
              <td>
                {u.id === me.id ? (
                  <span className="badge">{u.role} (you)</span>
                ) : (
                  <form action={changeRole} className="row">
                    <input type="hidden" name="id" value={u.id} />
                    <select name="role" defaultValue={u.role} aria-label="Role">
                      <option>user</option>
                      <option>editor</option>
                      <option>admin</option>
                    </select>
                    <button className="secondary" type="submit">
                      Save
                    </button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
