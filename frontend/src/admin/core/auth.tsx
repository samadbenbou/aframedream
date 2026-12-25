import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, ensureCsrf } from '@/lib/api';
import type { AuthUser, Wrapped } from '@/lib/types';
import { forgetDevice } from './device';

interface AuthCtx {
  user: AuthUser | null;
  loading: boolean;
  /** With several abilities, one of them is enough. */
  can: (ability: string | string[]) => boolean;
  login: (email: string, password: string, remember: boolean) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refresh: () => Promise<unknown>;
  setUser: (u: AuthUser) => void;
}

const Ctx = createContext<AuthCtx | null>(null);
export const ME_KEY = ['auth', 'me'] as const;

async function fetchMe(): Promise<AuthUser | null> {
  try {
    const res = await api.get<Wrapped<AuthUser>>('auth/me');
    return res.data;
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 419)) return null;
    throw e;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const me = useQuery({ queryKey: ME_KEY, queryFn: fetchMe, retry: false, staleTime: 5 * 60_000 });

  // Any 401 from an admin query/mutation means the session expired → drop the user (RequireAuth redirects to login).
  useEffect(() => {
    const onError = (error: unknown) => {
      if (error instanceof ApiError && error.status === 401) qc.setQueryData(ME_KEY, null);
    };
    const unsubQ = qc.getQueryCache().subscribe((event) => {
      if (event.type === 'updated' && event.action.type === 'error' && event.query.queryKey[0] !== 'auth') onError(event.action.error);
    });
    const unsubM = qc.getMutationCache().subscribe((event) => {
      if (event.type === 'updated' && event.action.type === 'error') onError(event.action.error);
    });
    return () => {
      unsubQ();
      unsubM();
    };
  }, [qc]);

  const login = useCallback(
    async (email: string, password: string, remember: boolean) => {
      await ensureCsrf(true);
      const res = await api.post<Wrapped<AuthUser>>('auth/login', { email, password, remember });
      qc.setQueryData(ME_KEY, res.data);
      return res.data;
    },
    [qc],
  );

  const logout = useCallback(async () => {
    await forgetDevice();
    try {
      await api.post('auth/logout');
    } catch {
      /* already logged out */
    }
    qc.clear();
    qc.setQueryData(ME_KEY, null);
  }, [qc]);

  const value = useMemo<AuthCtx>(() => {
    const user = me.data ?? null;
    return {
      user,
      loading: me.isLoading,
      can: (ability) => [ability].flat().some((a) => !!user?.abilities?.includes(a)),
      login,
      logout,
      refresh: () => me.refetch(),
      setUser: (u) => qc.setQueryData(ME_KEY, u),
    };
  }, [me, login, logout, qc]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth outside AuthProvider');
  return ctx;
}
