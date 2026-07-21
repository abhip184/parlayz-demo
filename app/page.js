'use client';

import { useState, useCallback, useEffect } from 'react';
import { LandingPage }     from '@/components/pages/LandingPage';
import { LoginPage }       from '@/components/pages/LoginPage';
import { SignupPage }      from '@/components/pages/SignupPage';
import { ProfilePage }     from '@/components/pages/ProfilePage';
import { SettingsPage }    from '@/components/pages/SettingsPage';
import { CategoriesPage }  from '@/components/pages/CategoriesPage';
import { StatementsPage }  from '@/components/pages/StatementsPage';
import { LiveDebatesPage } from '@/components/pages/LiveDebatesPage';
import { MatchmakingPage } from '@/components/pages/MatchmakingPage';
import { DebateRoom }      from '@/components/pages/DebateRoom';
import { RatingPage }      from '@/components/pages/RatingPage';
import { AuthContext }     from '@/lib/context/AuthContext';
import { getSupabaseClient } from '@/lib/db/client';
import { MIN_RATED_DEBATE_SECONDS } from '@/lib/constants';

const PUBLIC_PAGES = new Set(['landing', 'login', 'signup']);

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-p-bg flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-p-border border-t-p-purple rounded-full animate-spin" />
        <p className="text-p-gray text-sm font-sans">Loading…</p>
      </div>
    </div>
  );
}

export default function App() {
  const [page, setPage]             = useState('landing');
  const [pageProps, setPageProps]   = useState({});
  const [livekitRoom, setLivekitRoom]   = useState(null);
  const [opponentName, setOpponentName] = useState(null);
  const [matchContext, setMatchContext] = useState(null); // { matchId, opponentId }

  // ── Auth state ──────────────────────────────────────────────────────────────
  const [user, setUser]         = useState(null);
  const [profile, setProfile]   = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const navigate = useCallback((target, props = {}) => {
    setPageProps(props);
    setPage(target);
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  }, []);

  const fetchAndSetProfile = useCallback(async () => {
    try {
      const res = await fetch('/api/profile');
      if (res.ok) {
        const data = await res.json();
        setProfile(data);
        return data;
      }
    } catch (_) {}
    return null;
  }, []);

  useEffect(() => {
    const supabase = getSupabaseClient();

    async function init() {
      const { data: { user: u } } = await supabase.auth.getUser();
      if (u) {
        setUser(u);
        await fetchAndSetProfile();
        setPage(prev => PUBLIC_PAGES.has(prev) ? 'categories' : prev);
      }
      setAuthLoading(false);
    }

    init();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        setUser(session.user);
        await fetchAndSetProfile();
        // Only redirect if currently on a public (pre-auth) page
        setPage(prev => PUBLIC_PAGES.has(prev) ? 'categories' : prev);
      } else {
        setUser(null);
        setProfile(null);
        setPage('landing');
        setPageProps({});
        setLivekitRoom(null);
        setOpponentName(null);
        setMatchContext(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [fetchAndSetProfile]);

  // ── Debate lifecycle ────────────────────────────────────────────────────────

  const handleMatchFound = useCallback((room, oppName, ctx = null) => {
    setLivekitRoom(room);
    setOpponentName(oppName);
    if (ctx) setMatchContext(ctx);
  }, []);

  // Spec's MVP rule: only send the user through the rating flow if the
  // discussion actually ran long enough to have something worth rating.
  const handleDebateEnd = useCallback((durationSeconds) => {
    setLivekitRoom(null);
    setOpponentName(null);
    if (durationSeconds >= MIN_RATED_DEBATE_SECONDS) {
      navigate('rating');
    } else {
      setMatchContext(null);
      navigate('categories');
    }
  }, [navigate]);

  // ── Render ──────────────────────────────────────────────────────────────────

  if (authLoading) return <LoadingScreen />;

  // Unauthenticated shell — only public pages, no TopNav/Sidebar
  if (!user) {
    if (page === 'signup') return <div className="font-sans"><SignupPage navigate={navigate} /></div>;
    if (page === 'login')  return <div className="font-sans"><LoginPage  navigate={navigate} /></div>;
    return <div className="font-sans"><LandingPage navigate={navigate} /></div>;
  }

  // Authenticated identity
  const userId   = user.id;
  const userName = profile?.username ?? user.user_metadata?.username ?? user.email?.split('@')[0] ?? 'Debater';

  return (
    <AuthContext.Provider value={{ user, profile, navigate, onProfileUpdate: setProfile }}>
      <div className="font-sans">
        {page === 'profile' && (
          <ProfilePage
            navigate={navigate}
            user={user}
            profile={profile}
            onProfileUpdate={setProfile}
          />
        )}
        {page === 'settings' && (
          <SettingsPage
            navigate={navigate}
            user={user}
            profile={profile}
            onProfileUpdate={setProfile}
          />
        )}
        {page === 'categories' && <CategoriesPage navigate={navigate} />}
        {page === 'statements' && <StatementsPage navigate={navigate} category={pageProps.category} />}
        {page === 'live' && <LiveDebatesPage navigate={navigate} />}
        {page === 'matchmaking' && (
          <MatchmakingPage
            navigate={navigate}
            category={pageProps.category}
            statement={pageProps.statement}
            statementId={pageProps.statementId}
            stance={pageProps.stance}
            language={pageProps.language}
            timestamp={pageProps.timestamp}
            userId={userId}
            userName={userName}
            onMatchFound={handleMatchFound}
          />
        )}
        {page === 'debate' && (
          <DebateRoom
            navigate={navigate}
            category={pageProps.category}
            statement={pageProps.statement}
            stance={pageProps.stance}
            discussionMode={pageProps.discussionMode}
            livekitRoom={livekitRoom}
            opponentName={opponentName}
            matchId={matchContext?.matchId}
            userId={userId}
            onLeave={handleDebateEnd}
          />
        )}
        {page === 'rating' && (
          <RatingPage
            navigate={navigate}
            opponentName={opponentName}
            matchContext={matchContext}
            category={matchContext?.category}
          />
        )}
      </div>
    </AuthContext.Provider>
  );
}
