import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Interest, UserGoal } from '@vibe/shared';
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/**
 * Preferences kept on the device. A guest's onboarding answers live here and
 * are sent to the API after sign-up (UI/UX spec §4.2).
 */
interface LocalPrefs {
  onboardingDone: boolean;
  interests: Interest[];
  goal: UserGoal | null;
  recentSearches: string[];
  /** The user read and accepted the photo rules once on this device. */
  photoRulesAccepted: boolean;
  acceptPhotoRules: () => void;
  completeOnboarding: (interests: Interest[], goal: UserGoal | null) => void;
  addRecentSearch: (q: string) => void;
  clearRecentSearches: () => void;
  reset: () => void;
}

const initial = {
  onboardingDone: false,
  interests: [],
  goal: null,
  recentSearches: [],
  photoRulesAccepted: false,
};

export const useLocalPrefs = create<LocalPrefs>()(
  persist(
    (set) => ({
      ...initial,
      completeOnboarding: (interests, goal) => set({ onboardingDone: true, interests, goal }),
      addRecentSearch: (q) =>
        set((s) => ({
          recentSearches: [q, ...s.recentSearches.filter((x) => x !== q)].slice(0, 8),
        })),
      clearRecentSearches: () => set({ recentSearches: [] }),
      acceptPhotoRules: () => set({ photoRulesAccepted: true }),
      reset: () => set(initial),
    }),
    {
      name: 'vibe.prefs',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ onboardingDone, interests, goal, recentSearches, photoRulesAccepted }) => ({
        onboardingDone,
        interests,
        goal,
        recentSearches,
        photoRulesAccepted,
      }),
    },
  ),
);

/** True once the stored preferences have been read from disk. */
export function useLocalPrefsHydrated(): boolean {
  const [hydrated, setHydrated] = useState(useLocalPrefs.persist.hasHydrated());
  useEffect(() => {
    const unsub = useLocalPrefs.persist.onFinishHydration(() => setHydrated(true));
    setHydrated(useLocalPrefs.persist.hasHydrated());
    return unsub;
  }, []);
  return hydrated;
}
