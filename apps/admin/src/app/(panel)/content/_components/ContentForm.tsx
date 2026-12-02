'use client';

import type { AdminContentFull, CategoriesResponse, ContentType } from '@vibe/shared';
import { useActionState } from 'react';
import { contentToDefaults } from '@/lib/content-form';
import { saveContent, type FormState } from '../actions';

interface MediaOption {
  id: string;
  label: string;
}

interface Props {
  type: ContentType;
  content?: AdminContentFull;
  categories: CategoriesResponse;
  media: MediaOption[];
}

export function ContentForm({ type, content, categories, media }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveContent, {});
  const d = contentToDefaults(content);
  const cats = categories.categories.filter((c) => c.type === type);
  const groups = [...new Set(categories.tags.map((t) => t.group))];

  return (
    <form action={action} style={{ display: 'grid', gap: 16 }}>
      <input type="hidden" name="type" value={type} />
      {content ? <input type="hidden" name="id" value={content.id} /> : null}
      {d.mediaIds.map((m) => (
        <input key={m} type="hidden" name="mediaIds" value={m} />
      ))}
      {d.relatedIds.map((r) => (
        <input key={r} type="hidden" name="relatedIds" value={r} />
      ))}

      {state.errors?.length ? (
        <div role="alert" className="errors">
          <strong>Not saved:</strong>
          <ul style={{ margin: '4px 0 0' }}>
            {state.errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {state.saved ? (
        <p role="status" className="notice" style={{ margin: 0 }}>
          Saved.
        </p>
      ) : null}

      <section className="card grid">
        <label>
          Title
          <input name="title" defaultValue={d.title} required maxLength={120} />
        </label>
        <label>
          Slug (URL name)
          <input name="slug" defaultValue={d.slug} required pattern="[a-z0-9]+(-[a-z0-9]+)*" />
        </label>
        <label>
          Category
          <select name="categorySlug" defaultValue={d.categorySlug} required>
            <option value="">Choose…</option>
            {cats.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Difficulty
          <select name="difficulty" defaultValue={d.difficulty}>
            <option value="">—</option>
            <option value="easy">easy</option>
            <option value="medium">medium</option>
            <option value="hard">hard</option>
          </select>
        </label>
        <label style={{ gridColumn: '1 / -1' }}>
          Summary
          <textarea name="summary" defaultValue={d.summary} required maxLength={500} />
        </label>
        <label>
          Cover image
          <select name="coverMediaId" defaultValue={d.coverMediaId}>
            <option value="">No cover yet</option>
            {media.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Featured rank (1 = first in “For you”)
          <input
            name="featuredRank"
            type="number"
            min={1}
            max={1000}
            defaultValue={d.featuredRank}
          />
        </label>
        <label style={{ flexDirection: 'row', alignItems: 'center' }}>
          <input type="checkbox" name="isPremium" defaultChecked={d.isPremium} /> Premium
        </label>
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>Tags</h2>
        <div className="grid">
          {groups.map((g) => (
            <fieldset key={g} style={{ border: 0, padding: 0 }}>
              <legend className="muted">{g}</legend>
              {categories.tags
                .filter((t) => t.group === g)
                .map((t) => {
                  const value = `${t.group}:${t.slug}`;
                  return (
                    <label key={value} style={{ flexDirection: 'row', fontWeight: 400 }}>
                      <input
                        type="checkbox"
                        name="tags"
                        value={value}
                        defaultChecked={d.tags.has(value)}
                      />
                      {t.name}
                    </label>
                  );
                })}
            </fieldset>
          ))}
        </div>
      </section>

      {type === 'pose' ? (
        <section className="card grid">
          <label>
            Hands
            <textarea name="handsTip" defaultValue={d.handsTip} required maxLength={300} />
          </label>
          <label>
            Body
            <textarea name="bodyTip" defaultValue={d.bodyTip} required maxLength={300} />
          </label>
          <label>
            Gaze
            <textarea name="gazeTip" defaultValue={d.gazeTip} required maxLength={300} />
          </label>
          <label>
            Camera
            <textarea name="cameraTip" defaultValue={d.cameraTip} required maxLength={300} />
          </label>
          <label>
            Extra tips (one per line)
            <textarea name="extraTips" defaultValue={d.extraTips} />
          </label>
          <label>
            People in the photo
            <input name="peopleCount" type="number" min={1} max={10} defaultValue={d.peopleCount} />
          </label>
        </section>
      ) : null}

      {type === 'reel' ? (
        <section className="card grid">
          <label style={{ gridColumn: '1 / -1' }}>
            Hook (first second on screen)
            <input name="hook" defaultValue={d.hook} required maxLength={200} />
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            Shots, one per line: seconds | what happens | camera angle | movement | lighting
            <textarea
              name="shots"
              defaultValue={d.shots}
              required
              style={{ minHeight: 140, fontFamily: 'monospace' }}
              placeholder="2 | Base outfit, look at camera | eye level"
            />
          </label>
          <label>
            Captions (one per line)
            <textarea name="captions" defaultValue={d.captions} />
          </label>
          <label>
            Hashtags (space separated)
            <input name="hashtags" defaultValue={d.hashtags} />
          </label>
          <label>
            Audio tip
            <input name="audioTip" defaultValue={d.audioTip} maxLength={300} />
          </label>
        </section>
      ) : null}

      {type === 'outfit' ? (
        <section className="card grid">
          <label style={{ gridColumn: '1 / -1' }}>
            Items, one per line: kind | name
            <textarea
              name="items"
              defaultValue={d.items}
              required
              style={{ fontFamily: 'monospace' }}
              placeholder="top | Lilac knit sweater"
            />
          </label>
          <label>
            Palette (#RRGGBB, comma separated)
            <input name="palette" defaultValue={d.palette} />
          </label>
          <label>
            Accessories (one per line)
            <textarea name="accessories" defaultValue={d.accessories} />
          </label>
          <label>
            Styling tip
            <input name="stylingTip" defaultValue={d.stylingTip} maxLength={300} />
          </label>
        </section>
      ) : null}

      <div>
        <button type="submit" disabled={pending}>
          {pending ? 'Saving…' : content ? 'Save changes' : 'Create draft'}
        </button>
      </div>
    </form>
  );
}
