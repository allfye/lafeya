import React, { createContext, useState, useContext, useEffect, useCallback, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { queryClientInstance } from '@/lib/query-client';
import { getProfile, signOut as authSignOut } from '@/services/authService';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [session, setSession] = useState(null);
    const [profile, setProfile] = useState(null);
    const [profileError, setProfileError] = useState(null);
    const [isLoadingAuth, setIsLoadingAuth] = useState(true);
    const [authError, setAuthError] = useState(null);
    const [authChecked, setAuthChecked] = useState(false);

    const activeUserIdRef = useRef(null);
    const syncCounterRef = useRef(0);

    const loadProfile = useCallback(async (authUser) => {
        if (!authUser || !supabase) {
            setProfile(null);
            setProfileError(null);
            return null;
        }
        try {
            setProfileError(null);
            const data = await getProfile(authUser.id);
            setProfile(data);
            return data;
        } catch (err) {
            console.error('Failed to load profile:', err);
            setProfile(null);
            setProfileError(err?.message || 'Gagal memuat profil pengguna dari Supabase.');
            return null;
        }
    }, []);

    const syncSession = useCallback(
        async (nextSession) => {
            const syncId = ++syncCounterRef.current;
            const prevUserId = activeUserIdRef.current;
            const nextUserId = nextSession?.user?.id || null;

            if (prevUserId !== nextUserId) {
                queryClientInstance.clear();
            }
            activeUserIdRef.current = nextUserId;
            setSession(nextSession ?? null);

            let nextProfile = null;
            if (nextSession?.user) {
                nextProfile = await loadProfile(nextSession.user);
            } else {
                setProfile(null);
                setProfileError(null);
            }

            if (syncId === syncCounterRef.current) {
                setIsLoadingAuth(false);
                setAuthChecked(true);
            }

            return {
                session: nextSession ?? null,
                profile: nextProfile,
                role: nextProfile?.role || 'user',
            };
        },
        [loadProfile]
    );

    const checkUserAuth = useCallback(async () => {
        if (!supabase) {
            activeUserIdRef.current = null;
            setSession(null);
            setProfile(null);
            setIsLoadingAuth(false);
            setAuthChecked(true);
            return { session: null, profile: null, role: 'user' };
        }
        try {
            setAuthError(null);
            const { data, error } = await supabase.auth.getSession();
            if (error) throw error;
            return await syncSession(data.session ?? null);
        } catch (err) {
            console.error('User auth check failed:', err);
            setAuthError({ type: 'unknown', message: err.message });
            setIsLoadingAuth(false);
            setAuthChecked(true);
            return { session: null, profile: null, role: 'user' };
        }
    }, [syncSession]);

    useEffect(() => {
        if (!supabase) {
            setIsLoadingAuth(false);
            setAuthChecked(true);
            return;
        }

        let mounted = true;
        checkUserAuth();

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((event, nextSession) => {
            if (!mounted) return;
            // Defer Supabase profile queries outside onAuthStateChange callback
            // to avoid auth lock contention during signIn / signOut / token refresh.
            setTimeout(() => {
                if (!mounted) return;
                if (event === 'PASSWORD_RECOVERY') {
                    syncSession(nextSession ?? null);
                    if (typeof window !== 'undefined' && window.location.pathname !== '/reset-password') {
                        window.location.replace('/reset-password');
                    }
                } else if (event === 'SIGNED_OUT') {
                    syncSession(null);
                } else {
                    syncSession(nextSession ?? null);
                }
            }, 0);
        });

        return () => {
            mounted = false;
            subscription?.unsubscribe();
        };
    }, [checkUserAuth, syncSession]);

    const refreshProfile = useCallback(async () => {
        if (session?.user) {
            return await loadProfile(session.user);
        }
        return null;
    }, [session, loadProfile]);

    const logout = async (redirectPath = '/login') => {
        try {
            if (supabase) {
                await authSignOut();
            }
        } catch (err) {
            console.error('Logout error:', err);
        } finally {
            syncCounterRef.current += 1;
            activeUserIdRef.current = null;
            queryClientInstance.clear();
            setSession(null);
            setProfile(null);
            setProfileError(null);
            setAuthError(null);
            setIsLoadingAuth(false);
            setAuthChecked(true);
            if (redirectPath && typeof window !== 'undefined') {
                window.location.replace(redirectPath);
            }
        }
    };

    const navigateToLogin = (targetReturnTo) => {
        if (typeof window === 'undefined') return;
        const target = targetReturnTo || window.location.pathname + window.location.search;
        const query = target && target !== '/login' && target !== '/' ? `?returnTo=${encodeURIComponent(target)}` : '';
        window.location.href = `/login${query}`;
    };

    const mergedUser = session?.user
        ? {
              ...session.user,
              ...(profile || {}),
              id: session.user.id,
              email: profile?.email || session.user.email,
              full_name:
                  profile?.full_name ||
                  session.user.user_metadata?.full_name ||
                  session.user.user_metadata?.name ||
                  '',
              role: profile?.role || 'user',
          }
        : null;

    return (
        <AuthContext.Provider
            value={{
                user: mergedUser,
                profile,
                session,
                isAuthenticated: Boolean(session?.user),
                isLoadingAuth,
                isLoadingPublicSettings: false,
                isSupabaseConfigured,
                authError,
                profileError,
                authChecked,
                logout,
                navigateToLogin,
                checkUserAuth,
                syncSession,
                refreshProfile,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
