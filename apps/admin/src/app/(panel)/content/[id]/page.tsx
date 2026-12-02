import type { AdminContentFull, MeResponse } from '@vibe/shared';
import Link from 'next/link';
import { api } from '@/lib/api';
import { ContentForm } from '../_components/ContentForm';
import { StatusActions } from '../_components/StatusActions';
import { formData } from '../_components/data';

export default async function EditContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [content, me, { categories, media }] = await Promise.all([
    api<AdminContentFull>(`/admin/content/${id}`),
    api<MeResponse>('/me'),
    formData(),
  ]);
  return (
    <>
      <p>
        <Link href="/content">← All content</Link>
      </p>
      <h1>{content.title}</h1>
      <StatusActions content={content} canDelete={me.role === 'admin'} />
      <div style={{ height: 16 }} />
      <ContentForm type={content.type} content={content} categories={categories} media={media} />
    </>
  );
}
