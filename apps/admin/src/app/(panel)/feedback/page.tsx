import { revalidatePath } from 'next/cache';
import { api } from '@/lib/api';

interface FeedbackRow {
  id: string;
  category: string;
  message: string;
  appVersion: string | null;
  platform: string | null;
  status: 'new' | 'reviewed' | 'closed';
  createdAt: string;
}

async function setStatus(form: FormData) {
  'use server';
  await api(`/admin/feedback/${String(form.get('id'))}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: String(form.get('status')) }),
  });
  revalidatePath('/feedback');
}

export default async function FeedbackPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  const { items } = await api<{ items: FeedbackRow[] }>(`/admin/feedback${qs}`);
  return (
    <>
      <h1>Feedback</h1>
      <form className="row" style={{ marginBottom: 12 }}>
        <select name="status" defaultValue={status ?? ''} aria-label="Status">
          <option value="">All</option>
          <option value="new">new</option>
          <option value="reviewed">reviewed</option>
          <option value="closed">closed</option>
        </select>
        <button className="secondary" type="submit">
          Filter
        </button>
      </form>
      <table>
        <thead>
          <tr>
            <th>Message</th>
            <th>Category</th>
            <th>App</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {items.map((f) => (
            <tr key={f.id}>
              <td>
                {f.message}
                <div className="muted">{new Date(f.createdAt).toLocaleString()}</div>
              </td>
              <td>{f.category}</td>
              <td className="muted">
                {f.platform ?? '—'} {f.appVersion ?? ''}
              </td>
              <td>
                <form action={setStatus} className="row">
                  <input type="hidden" name="id" value={f.id} />
                  <select name="status" defaultValue={f.status} aria-label="Status">
                    <option>new</option>
                    <option>reviewed</option>
                    <option>closed</option>
                  </select>
                  <button className="secondary" type="submit">
                    Save
                  </button>
                </form>
              </td>
            </tr>
          ))}
          {items.length === 0 ? (
            <tr>
              <td colSpan={4} className="muted">
                No feedback.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </>
  );
}
