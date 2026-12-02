'use client';

import type { AdminContentFull } from '@vibe/shared';
import { useActionState, useRef, useState } from 'react';
import { changeStatus, type StatusState } from '../actions';

export function StatusActions({
  content,
  canDelete,
}: {
  content: AdminContentFull;
  canDelete: boolean;
}) {
  const [state, action, pending] = useActionState<StatusState, FormData>(changeStatus, {});
  // Converted in the browser so the editor's own time zone is used.
  const [publishAt, setPublishAt] = useState('');
  // The pressed button is not part of the submitted form data, so it is written
  // into a hidden field right before the form submits.
  const opRef = useRef<HTMLInputElement>(null);
  const choose = (op: string) => () => {
    if (opRef.current) opRef.current.value = op;
  };
  return (
    <form action={action} className="card" style={{ display: 'grid', gap: 10 }}>
      <input type="hidden" name="id" value={content.id} />
      <input type="hidden" name="op" ref={opRef} defaultValue="" />
      <div className="row">
        <span className={`badge ${content.status}`}>{content.status}</span>
        {content.status !== 'draft' && content.publishedAt ? (
          <span className="muted">
            published at {new Date(content.publishedAt).toLocaleString()}
          </span>
        ) : null}
      </div>
      {state.errors?.length ? (
        <div role="alert" className="errors">
          <ul style={{ margin: 0 }}>
            {state.errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="row">
        <label>
          Schedule (optional)
          <input
            type="datetime-local"
            onChange={(e) =>
              setPublishAt(e.target.value ? new Date(e.target.value).toISOString() : '')
            }
          />
          <input type="hidden" name="publishAt" value={publishAt} />
        </label>
        <button type="submit" value="publish" onClick={choose('publish')} disabled={pending}>
          Publish
        </button>
        {content.status === 'published' ? (
          <button
            type="submit"
            value="unpublish"
            onClick={choose('unpublish')}
            className="secondary"
            disabled={pending}
          >
            Unpublish
          </button>
        ) : null}
        {content.status !== 'archived' ? (
          <button
            type="submit"
            value="archive"
            onClick={choose('archive')}
            className="secondary"
            disabled={pending}
          >
            Archive
          </button>
        ) : null}
        {canDelete ? (
          <button
            type="submit"
            value="delete"
            className="danger"
            disabled={pending}
            onClick={(e) => {
              choose('delete')();
              if (!window.confirm('Delete this idea for good? Saves of it are removed too.'))
                e.preventDefault();
            }}
          >
            Delete
          </button>
        ) : null}
      </div>
    </form>
  );
}
