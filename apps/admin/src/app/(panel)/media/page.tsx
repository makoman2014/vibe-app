import { api } from '@/lib/api';
import { Uploader } from './Uploader';

interface MediaRow {
  id: string;
  storageKey: string;
  mimeType: string;
  width: number | null;
  height: number | null;
  altText: string | null;
  license: string;
  source: string;
  credit: string | null;
  createdAt: string;
}

export default async function MediaPage() {
  const { items } = await api<{ items: MediaRow[] }>('/admin/media?limit=100');
  return (
    <>
      <h1>Images</h1>
      <p className="muted">
        Every image needs a source and a license. Images marked “placeholder” cannot be published.
      </p>
      <Uploader />
      <h2>Library</h2>
      <table>
        <thead>
          <tr>
            <th>File</th>
            <th>Size</th>
            <th>License</th>
            <th>Source / credit</th>
            <th>Added</th>
          </tr>
        </thead>
        <tbody>
          {items.map((m) => (
            <tr key={m.id}>
              <td>
                {m.altText ?? '—'}
                <div className="muted">{m.storageKey}</div>
              </td>
              <td>{m.width && m.height ? `${m.width}×${m.height}` : '—'}</td>
              <td>
                <span className={`badge ${m.license === 'placeholder' ? 'draft' : 'published'}`}>
                  {m.license}
                </span>
              </td>
              <td>
                {m.source}
                {m.credit ? <div className="muted">{m.credit}</div> : null}
              </td>
              <td className="muted">{new Date(m.createdAt).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
