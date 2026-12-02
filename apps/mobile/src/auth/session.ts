import type { LoginInput, MeResponse, ReactionValue, RegisterInput } from '@vibe/shared';
import { create } from 'zustand';
import { ApiCallError } from '../api/client';
import { endpoints } from '../api/endpoints';
import { api, onSessionExpired, secureTokenStorage } from '../api/instance';
import { clearQueryCache, queryClient } from '../api/query-client';
import { useLocalPrefs } from '../state/local-prefs';

const ep = endpoints(api);

type Status = 'loading' | 'guest' | 'signedIn';

/** What a guest tried to do before signing in; done right after they sign in. */
export type PendingAction =
  | { kind: 'save'; contentId: string }
  | { kind: 'react'; contentId: string; value: ReactionValue }
  | { kind: 'collection'; contentId: string };

/** Shown once after sign-in: a message and, for collections, the sheet to open. */
export interface AfterAuthNotice {
  message: string;
  openCollectionFor?: string;
}

interface SessionState {
  status: Status;
  user: MeResponse | null;
  pendingAction: PendingAction | null;
  notice: AfterAuthNotice | null;
  bootstrap: () => Promise<void>;
  signIn: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  setUser: (user: MeResponse) => void;
  setPendingAction: (action: PendingAction | null) => void;
  clearNotice: () => void;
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

/** Replays what the guest tapped before signing in. Returns what to tell them. */
async function replay(action: PendingAction | null): Promise<AfterAuthNotice | null> {
  if (!action) return null;
  try {
    if (action.kind === 'save') {
      await ep.save(action.contentId);
      return { message: 'Signed in. The idea is saved.' };
    }
    if (action.kind === 'react') {
      await ep.react(action.contentId, action.value);
      return { message: 'Signed in. Thanks for the feedback.' };
    }
    return { message: 'Signed in. Choose a collection.', openCollectionFor: action.contentId };
  } catch {
    return { message: 'Signed in, but that didn’t go through. Please try again.' };
  }
}

async function afterSignIn(
  user: MeResponse,
  get: () => SessionState,
): Promise<{ user: MeResponse; notice: AfterAuthNotice | null }> {
  const synced = await syncLocalPreferences(user);
  const notice = await replay(get().pendingAction);
  // Cached cards were fetched as a guest (no isSaved / myReaction): drop what is
  // not on screen and refetch what is, so nothing shows guest state afterwards.
  queryClient.removeQueries({ type: 'inactive' });
  await queryClient.invalidateQueries({ type: 'active' });
  return { user: synced, notice };
}

export const useSession = create<SessionState>()((set, get) => ({
  status: 'loading',
  user: null,
  pendingAction: null,
  notice: null,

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
    const { user, notice } = await afterSignIn(res.user, get);
    set({ status: 'signedIn', user, pendingAction: null, notice });
  },

  register: async (input) => {
    const res = await ep.register(input);
    await api.setTokens(res.tokens);
    const { user, notice } = await afterSignIn(res.user, get);
    set({ status: 'signedIn', user, pendingAction: null, notice });
  },

  signOut: async () => {
    const refreshToken = await secureTokenStorage.getRefreshToken();
    if (refreshToken) await ep.logout(refreshToken).catch(() => undefined);
    await api.clearTokens();
    await clearQueryCache();
    set({ status: 'guest', user: null, pendingAction: null });
  },

  deleteAccount: async () => {
    await ep.deleteMe();
    await api.clearTokens();
    await clearQueryCache();
    useLocalPrefs.getState().reset();
    set({ status: 'guest', user: null, pendingAction: null });
  },

  setUser: (user) => set({ user }),
  setPendingAction: (action) => set({ pendingAction: action }),
  clearNotice: () => set({ notice: null }),
}));

onSessionExpired(() => {
  void clearQueryCache();
  useSession.setState({ status: 'guest', user: null });
});
