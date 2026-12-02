'use client';

import { useState } from 'react';
import { registerMedia, requestUploadUrl } from './actions';

/** Reads the pixel size in the browser so the app can reserve space before loading. */
function imageSize(file: File): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = URL.createObjectURL(file);
  });
}

export function Uploader() {
  const [status, setStatus] = useState<{ kind: 'idle' | 'busy' | 'ok' | 'error'; text?: string }>({
    kind: 'idle',
  });

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const file = form.get('file');
    if (!(file instanceof File) || file.size === 0) {
      setStatus({ kind: 'error', text: 'Choose an image.' });
      return;
    }
    setStatus({ kind: 'busy', text: 'Uploading…' });
    const signed = await requestUploadUrl(file.type, file.size);
    if (!signed.ok) {
      setStatus({ kind: 'error', text: signed.error });
      return;
    }
    const put = await fetch(signed.data.uploadUrl, {
      method: 'PUT',
      headers: signed.data.headers,
      body: file,
    }).catch(() => undefined);
    if (!put?.ok) {
      setStatus({ kind: 'error', text: 'Upload to storage failed.' });
      return;
    }
    const size = await imageSize(file);
    const res = await registerMedia({
      storageKey: signed.data.storageKey,
      mimeType: file.type,
      sizeBytes: file.size,
      width: size?.width ?? null,
      height: size?.height ?? null,
      altText: form.get('altText') || null,
      source: form.get('source'),
      license: form.get('license'),
      credit: form.get('credit') || null,
    });
    setStatus(res.ok ? { kind: 'ok', text: 'Image added.' } : { kind: 'error', text: res.error });
    if (res.ok) e.currentTarget.reset();
  }

  return (
    <form onSubmit={onSubmit} className="card grid">
      <label>
        Image (JPEG, PNG, WebP, up to 10 MB)
        <input type="file" name="file" accept="image/jpeg,image/png,image/webp" required />
      </label>
      <label>
        Alt text (what is in the photo)
        <input name="altText" maxLength={300} />
      </label>
      <label>
        Source (own shoot, photographer, stock URL)
        <input name="source" required maxLength={300} />
      </label>
      <label>
        License
        <select name="license" required defaultValue="">
          <option value="" disabled>
            Choose…
          </option>
          <option value="owned">owned (our own shoot)</option>
          <option value="commissioned">commissioned</option>
          <option value="Unsplash License">Unsplash License</option>
          <option value="Pexels License">Pexels License</option>
          <option value="model release">model release signed</option>
        </select>
      </label>
      <label>
        Credit (shown in the app)
        <input name="credit" maxLength={200} />
      </label>
      <div style={{ alignSelf: 'end' }}>
        <button type="submit" disabled={status.kind === 'busy'}>
          Upload
        </button>
      </div>
      {status.text ? (
        <p
          role={status.kind === 'error' ? 'alert' : 'status'}
          className={status.kind === 'error' ? 'errors' : 'notice'}
          style={{ gridColumn: '1 / -1', margin: 0 }}
        >
          {status.text}
        </p>
      ) : null}
    </form>
  );
}
