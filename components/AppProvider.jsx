'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api, getToken, setToken } from '@/lib/client';

const Ctx = createContext(null);
export function useApp() { return useContext(Ctx); }

/** Holds the logged-in member, site stats and the login modal for the member site. */
export function AppProvider({ children }) {
  const [me, setMe] = useState(null);          // full "me" response (user, dash, settings…)
  const [ready, setReady] = useState(false);
  const [stats, setStats] = useState(null);
  const [auth, setAuth] = useState(null);      // 'login' | 'join' | null
  const [chat, setChat] = useState(false);     // live chat panel open?
  const timer = useRef(null);

  const refreshMe = useCallback(async () => {
    if (!getToken()) { setMe(null); return null; }
    try { const m = await api('me'); setMe(m); return m; }
    catch (e) { setToken(''); setMe(null); return null; }
  }, []);
  const refreshStats = useCallback(async () => { try { setStats(await api('publicStats')); } catch (e) {} }, []);

  useEffect(() => {
    try { const sp = new URLSearchParams(location.search), ref = sp.get('ref'); if (ref) localStorage.setItem('cb_ref', ref); if (sp.get('chat')) setChat(true); } catch (e) {}
    refreshMe().finally(() => setReady(true));
    refreshStats();
    timer.current = setInterval(() => { if (!document.hidden) refreshStats(); }, 60000);
    return () => clearInterval(timer.current);
  }, [refreshMe, refreshStats]);

  const setUser = useCallback((user) => setMe((m) => (m ? { ...m, user } : m)), []);
  const logout = useCallback(async () => { try { await api('logout'); } catch (e) {} setToken(''); setMe(null); location.href = '/'; }, []);
  const login = useCallback(async (token) => { setToken(token); await refreshMe(); }, [refreshMe]);

  const value = { me, user: me && me.user, ready, stats, refreshMe, refreshStats, setUser, logout, login, cpd: (me && me.coinsPerDollar) || (stats && stats.coinsPerDollar) || 1000, auth, openAuth: setAuth, chat, setChat };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
