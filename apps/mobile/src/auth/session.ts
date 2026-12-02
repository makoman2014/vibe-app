import type { LoginInput, MeResponse, RegisterInput } from '@vibe/shared';
import { create } from 'zustand';
import { ApiCallError } from '../api/client';
import { endpoints } from '../api/endpoints';
import { api, onSessionExpired, secureTokenStorage } from '../api/instance';
import { clearQueryCache, queryClient } from '../api/query-client';
import { useLocalPrefs } from '../state/local-prefs';

const ep = endpoints(api);

type Status = 'loading' | 'guest' | 'signedIn';

interface SessionState {
  status: Status;
  user: MeResponse | null;
  /** An idea a guest tried to save; saved right after they sign in. */
  pendingSaveId: string | null;
  bootstrap: () => Promise<void>;
  signIn: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  setUser: (user: MeResponse) => void;
  setPendingSave: (id: string | null) => void;
}

/** Send a guest's onboarding answers once the account exists. */
async function syncLocalPreferences(user: MeResponse): Promise<MeResponse> {
  const local = useLocalPrefs.getState();
  if (user.preferences.onboardingCompleted || !local.onboardingDone) return user;
  try {
    const preferences = await ep.putPreferences({ interests: local.interests, goal: local.goal });
    return { ...user, preferences };
  } catch {
    return user; // Not critical: the user can edit preferences in Profile.
  }
}

async function afterSignIn(user: MeResponse, get: () => SessionState): Promise<MeResponse> {
  const synced = await syncLocalPreferences(user);
  const pending = get().pendingSaveId;
  if (pending) {
    await ep.save(pending).catch(() => undefined);
  }
  // Cached cards were fetched as a guest (no isSaved / myReaction): drop what is
  // not on screen and refetch what is, so nothing shows guest state afterwards.
  queryClient.removeQueries({ type: 'inactive' });
  await queryClient.invalidateQueries({ type: 'active' });
  return synced;
}

export const useSession = create<SessionState>()((set, get) => ({
  status: 'loading',
  user: null,
  pendingSaveId: null,

  bootstrap: async () => {
    if (!(await api.hasSession())) {
      set({ status: 'guest', user: null });
      return;
    }
    try {
      set({ status: 'signedIn', user: await ep.me() });
    } catch (err) {
      if (err instanceof ApiCallError && (err.isNetwork || err.status >= 500)) {
        // Offline at launch: stay signed in with the stored token, load the profile later.
        set({ status: 'signedIn', user: null });
      } else {
        await api.clearTokens();
        set({ status: 'guest', user: null });
      }
    }
  },

  signIn: async (input) => {
    const res = await ep.login(input);
    await api.setTokens(res.tokens);
    const user = await afterSignIn(res.user, get);
    set({ status: 'signedIn', user, pendingSaveId: null });
  },

  register: async (input) => {
    const res = await ep.register(input);
    await api.setTokens(res.tokens);
    const user = await afterSignIn(res.user, get);
    set({ status: 'signedIn', user, pendingSaveId: null });
  },

  signOut: async () => {
    const refreshToken = await secureTokenStorage.getRefreshToken();
    if (refreshToken) await ep.logout(refreshToken).catch(() => undefined);
    await api.clearTokens();
    await clearQueryCache();
    set({ status: 'guest', user: null, pendingSaveId: null });
  },

  deleteAccount: async () => {
    await ep.deleteMe();
    await api.clearTokens();
    await clearQueryCache();
    useLocalPrefs.getState().reset();
    set({ status: 'guest', user: null, pendingSaveId: null });
  },

  setUser: (user) => set({ user }),
  setPendingSave: (id) => set({ pendingSaveId: id }),
}));

onSessionExpired(() => {
  void clearQueryCache();
  useSession.setState({ status: 'guest', user: null });
});
