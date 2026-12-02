import type { ContentType } from '@vibe/shared';
import { ContentForm } from '../_components/ContentForm';
import { formData } from '../_components/data';

const TYPES: ContentType[] = ['pose', 'reel', 'outfit'];

export default async function NewContent({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type: raw } = await searchParams;
  const type = TYPES.includes(raw as ContentType) ? (raw as ContentType) : 'pose';
  const { categories, media } = await formData();
  return (
    <>
      <h1>New {type}</h1>
      <p className="muted">
        It is saved as a draft. Publish it from the next page when it is ready.
      </p>
      <ContentForm type={type} categories={categories} media={media} />
    </>
  );
}
