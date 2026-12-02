import {
  CONTENT_STATUSES,
  CONTENT_TYPES,
  type AdminContentRow,
  type CursorPage,
} from '@vibe/shared';
import Link from 'next/link';
import { api } from '@/lib/api';

type Search = Promise<Record<string, string | undefined>>;

export default async function ContentList({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  for (const key of ['type', 'status', 'q', 'cursor'] as const) {
    if (sp[key]) qs.set(key, sp[key]!);
  }
  const page = await api<CursorPage<AdminContentRow>>(`/admin/content?${qs.toString()}`);

  return (
    <>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h1>Content</h1>
        <div className="row">
          <Link className="button" href="/content/new?type=pose">
            New pose
          </Link>
          <Link className="button" href="/content/new?type=reel">
            New Reel
          </Link>
          <Link className="button" href="/content/new?type=outfit">
            New outfit
          </Link>
        </div>
      </div>
      <form className="row" style={{ marginBottom: 12 }}>
        <select name="type" defaultValue={sp.type ?? ''} aria-label="Type">
          <option value="">All types</option>
          {CONTENT_TYPES.filter((t) => t !== 'beauty').map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select name="status" defaultValue={sp.status ?? ''} aria-label="Status">
          <option value="">All statuses</option>
          {CONTENT_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <input name="q" placeholder="Search title or slug" defaultValue={sp.q ?? ''} />
        <button type="submit" className="secondary">
          Filter
        </button>
      </form>
      <table>
        <thead>
          <tr>
            <th>Title</th>
            <th>Type</th>
            <th>Status</th>
            <th>Category</th>
            <th>Cover</th>
            <th>Updated</th>
          </tr>
        </thead>
        <tbody>
          {page.items.map((c) => (
            <tr key={c.id}>
              <td>
                <Link href={`/content/${c.id}`}>{c.title}</Link>
                <div className="muted">{c.slug}</div>
              </td>
              <td>{c.type}</td>
              <td>
                <span className={`badge ${c.status}`}>{c.status}</span>
                {c.status === 'published' &&
                c.publishedAt &&
                new Date(c.publishedAt) > new Date() ? (
                  <div className="muted">scheduled {new Date(c.publishedAt).toLocaleString()}</div>
                ) : null}
              </td>
              <td>{c.categorySlug}</td>
              <td>{c.hasCover ? '✓' : '—'}</td>
              <td className="muted">{new Date(c.updatedAt).toLocaleString()}</td>
            </tr>
          ))}
          {page.items.length === 0 ? (
            <tr>
              <td colSpan={6} className="muted">
                Nothing found.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
      {page.nextCursor ? (
        <p>
          <Link
            href={`/content?${new URLSearchParams({ ...Object.fromEntries(qs), cursor: page.nextCursor })}`}
          >
            Next page →
          </Link>
        </p>
      ) : null}
    </>
  );
}
