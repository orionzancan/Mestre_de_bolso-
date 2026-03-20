import { use } from 'react';
import { redirect } from 'next/navigation';

export default function StoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  redirect(`/story/${id}/vault`);
}
