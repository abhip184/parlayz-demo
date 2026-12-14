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
import { InviteHostPage }  from '@/components/pages/InviteHostPage';
import { GuestConversationPage } from '@/components/pages/GuestConversationPage';
import { DebateRoom }      from '@/components/pages/DebateRoom';
import { RatingPage }      from '@/components/pages/RatingPage';
import { AdminPage }       from '@/components/pages/AdminPage';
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

  // Shared-invite-link deep link (?join=<matchId>) — null until checked,
  // false once checked with no join param, or the matchId. Read inside an
  // effect (not during render) so the server-rendered HTML and the client's
  // first hydration pass match exactly — reading window.location.search and
  // calling history.replaceState directly in the render body caused a
  // hydration mismatch that made React silently discard the result and fall
  // through to the normal authenticated flow instead of the guest page. No
  // login required to join (see GuestConversationPage below).
  const [joinMatchId, setJoinMatchId] = useState(null);
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('join');
    if (fromUrl) window.history.replaceState(null, '', window.location.pathname);
    setJoinMatchId(fromUrl || false);
  }, []);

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

  // profile is fetched once at login and otherwise only patched locally
  // (onProfileUpdate) after an edit the user themselves made — it never
  // picks up a rating an opponent submits after a debate. Refetch whenever
  // the Profile page is opened so those points show up without a hard
  // refresh (which was the only thing that worked before this effect).
  useEffect(() => {
    if (page === 'profile' && user) fetchAndSetProfile();
  }, [page, user, fetchAndSetProfile]);

  // ── Debate lifecycle ────────────────────────────────────────────────────────

  const handleMatchFound = useCallback((room, oppName, ctx = null) => {
    setLivekitRoom(room);
    setOpponentName(oppName);
    if (ctx) setMatchContext(ctx);
  }, []);

  // Spec's MVP rule: only send the user through the rating flow if the
  // discussion actually ran long enough to have something worth rating —
  // and only if there's an actual account on the other side to rate (a
  // no-account guest opponent leaves matchContext.opponentId null).
  const handleDebateEnd = useCallback((durationSeconds) => {
    setLivekitRoom(null);
    setOpponentName(null);
    if (durationSeconds >= MIN_RATED_DEBATE_SECONDS && matchContext?.opponentId) {
      navigate('rating');
    } else {
      setMatchContext(null);
      navigate('categories');
    }
  }, [navigate, matchContext]);

  // ── Render ──────────────────────────────────────────────────────────────────

  // Public invite-link landing — no account needed, so this is checked
  // before auth even resolves. Entirely self-contained (own loading/error/
  // name-entry/room states), outside AuthContext and the authenticated shell.
  // joinMatchId === null means "haven't checked the URL yet" — show the same
  // loading screen the authLoading path would, so there's nothing to flip
  // away from once the check resolves.
  if (joinMatchId === null) return <LoadingScreen />;
  if (joinMatchId) {
    return <div className="font-sans"><GuestConversationPage matchId={joinMatchId} /></div>;
  }

  if (authLoading) return <LoadingScreen />;

  // Unauthenticated shell — only public pages, no TopNav/Sidebar
  if (!user) {
    if (page === 'signup') return <div className="font-sans"><SignupPage navigate={navigate} /></div>;
    if (page === 'login')  return <div className="font-sans"><LoginPage  navigate={navigate} /></div>;
    return <div className="font-sans"><LandingPage navigate={navigate} /></div>;
  }

  // Authenticated identity
  const userId   = user.id;
  const userName = profile?.username ?? user.user_metadata?.username ?? user.email?.split('@')[0] ?? 'Member';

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
        {page === 'admin' && <AdminPage navigate={navigate} />}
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
        {page === 'inviteHost' && (
          <InviteHostPage
            navigate={navigate}
            category={pageProps.category}
            title={pageProps.title}
            matchId={pageProps.matchId}
            roomName={pageProps.roomName}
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
            livekitRoom={livekitRoom}
            opponentName={opponentName}
            opponentStance={matchContext?.opponentStance}
            matchId={matchContext?.matchId}
            userId={userId}
            canConnect={!!matchContext?.opponentId}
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
