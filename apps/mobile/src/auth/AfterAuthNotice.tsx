import { router } from 'expo-router';
import { useEffect } from 'react';
import { useToast } from '../ui/Toast';
import { useSession } from './session';

/**
 * After sign-in: tells the user that what they tapped as a guest was done, and
 * opens the collection sheet if that is what they asked for. Renders nothing.
 */
export function AfterAuthNotice() {
  const notice = useSession((s) => s.notice);
  const clearNotice = useSession((s) => s.clearNotice);
  const toast = useToast();

  useEffect(() => {
    if (!notice) return;
    clearNotice();
    toast(notice.message);
    const id = notice.openCollectionFor;
    if (!id) return;
    // Wait for the sign-in screens to close before opening the sheet. Not cleared on
    // re-render: clearing the notice above re-renders this component at once.
    setTimeout(
      () => router.push({ pathname: '/save-to-collection', params: { contentId: id } }),
      450,
    );
  }, [notice, clearNotice, toast]);

  return null;
}
