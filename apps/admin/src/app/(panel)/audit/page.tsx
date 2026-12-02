import type { MeResponse } from '@vibe/shared';
import { redirect } from 'next/navigation';
import { api } from '@/lib/api';

interface AuditRow {
  id: string;
  actorEmail: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  changes: unknown;
  createdAt: string;
}

export default async function AuditPage() {
  const me = await api<MeResponse>('/me');
  if (me.role !== 'admin') redirect('/content');
  const { items } = await api<{ items: AuditRow[] }>('/admin/audit?limit=200');
  return (
    <>
      <h1>Audit log</h1>
      <table>
        <thead>
          <tr>
            <th>When</th>
            <th>Who</th>
            <th>Action</th>
            <th>What</th>
            <th>Change</th>
          </tr>
        </thead>
        <tbody>
          {items.map((a) => (
            <tr key={a.id}>
              <td className="muted">{new Date(a.createdAt).toLocaleString()}</td>
              <td>{a.actorEmail ?? '(deleted user)'}</td>
              <td>{a.action}</td>
              <td className="muted">
                {a.entityType} {a.entityId?.slice(0, 8)}
              </td>
              <td>
                <code style={{ fontSize: 12 }}>{a.changes ? JSON.stringify(a.changes) : ''}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
