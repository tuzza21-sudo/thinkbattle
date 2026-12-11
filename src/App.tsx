import { lazy, Suspense, useCallback, useState, useEffect, useEffectEvent, type ReactNode } from 'react';
import { Navigate, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import './App.css';
import './components/HomeStudio.css';
import './components/ServiceStudio.css';
import { AuthModal } from './components/AuthModal';
import { ProfileCompletionDialog } from './components/ProfileCompletionDialog';
import { BetaRecruitPopup } from './components/BetaRecruitPopup';
import { listenForAppAuthReturn } from './lib/nativeApp';
import { listenForPushTaps } from './lib/appPush';
import { incomingLoungeRing, listenForIncomingCalls, rememberCallReceivedAt } from './lib/appIncomingCall';
import { AppPushBanner } from './components/AppPushBanner';
import { captureMetaClickId, initMetaPixel, trackMetaOnce, trackMetaPageView } from './lib/metaPixel';
import { captureFirstTouch, saveFirstTouch } from './lib/attribution';
import { AuthenticatedRoute } from './components/AuthenticatedRoute';
import { isSuperAdminUser } from './lib/superAdmin';
import { applySeo, seoFor } from './lib/seo';
import { seoGuideByPath, seoGuides } from './lib/seoContent';
import {
  clearOAuthCallbackError,
  getCurrentUser,
  getOAuthCallbackError,
  isLoungeProfileComplete,
  signInAsGuest,
  signOut,
  subscribeToAuthChanges,
} from './lib/auth';
import type { AppUser } from './types';

const LiveDebateRoom = lazy(async () => {
  const module = await import('./components/LiveDebateRouter');
  return { default: module.LiveDebateRouter };
});

const DebateLobbyPage = lazy(async () => {
  const module = await import('./components/DebateLobbyPage');
  return { default: module.DebateLobbyPage };
});

const LandingPage = lazy(async () => ({ default: (await import('./components/LandingPage')).LandingPage }));
const Arena = lazy(async () => ({ default: (await import('./components/Arena')).Arena }));
const HistoryPage = lazy(async () => ({ default: (await import('./components/HistoryPage')).HistoryPage }));
const AboutPage = lazy(async () => ({ default: (await import('./components/AboutPage')).AboutPage }));
const SharedReportPage = lazy(async () => ({ default: (await import('./components/SharedReportPage')).SharedReportPage }));
const ArgumentLibraryPage = lazy(async () => ({ default: (await import('./components/ArgumentLibraryPage')).ArgumentLibraryPage }));
const AdminDashboard = lazy(async () => ({ default: (await import('./components/AdminDashboard')).AdminDashboard }));
const LoungeKnowledgePage = lazy(async () => ({ default: (await import('./components/LoungeKnowledgePage')).LoungeKnowledgePage }));
const SuperAdminDashboard = lazy(async () => ({ default: (await import('./components/SuperAdminDashboard')).SuperAdminDashboard }));
const InstitutionTopicsPage = lazy(async () => ({ default: (await import('./components/InstitutionTopicsPage')).InstitutionTopicsPage }));
const B2BMarketingPage = lazy(async () => ({ default: (await import('./components/B2BMarketingPage')).B2BMarketingPage }));
const B2BMarketingV2Page = lazy(async () => ({ default: (await import('./components/B2BMarketingV2Page')).B2BMarketingV2Page }));
const SimulationHubPage = lazy(async () => ({ default: (await import('./components/SimulationHubPage')).SimulationHubPage }));
const SimulationSessionPage = lazy(async () => ({ default: (await import('./components/SimulationSessionPage')).SimulationSessionPage }));
const PersonalTrainingPage = lazy(async () => ({ default: (await import('./components/PersonalTrainingPage')).PersonalTrainingPage }));
const LegalPage = lazy(async () => ({ default: (await import('./components/LegalPage')).LegalPage }));
const LoungePaymentResult = lazy(async () => ({ default: (await import('./components/LoungePricing')).LoungePaymentResult }));
const LoungePage = lazy(async () => ({ default: (await import('./components/LoungePage')).LoungePage }));
const SeoGuidePage = lazy(async () => ({ default: (await import('./components/SeoGuidePage')).SeoGuidePage }));
const LoungePersonaPage = lazy(async () => ({ default: (await import('./components/LoungePersonaPage')).LoungePersonaPage }));

/** /lounge was the lounge home's old address (push links, bookmarks): it opens the home at the bare domain, keeping the query and any state. */
function LoungeHomeRedirect() {
  const { search, hash, state } = useLocation();
  return <Navigate to={{ pathname: '/', search, hash }} state={state} replace />;
}

function App() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const openIncomingCall = useEffectEvent((room: string, ring: string, receivedAt: number) => {
    rememberCallReceivedAt(receivedAt);
    navigate(`/lounge/${room}?ring=${ring}`, { replace: true, state: { callReceivedAt: receivedAt } });
  });
  const normalizedPath = pathname.replace(/\/$/, '') || '/';
  const isHomeRoute = ['/debate', '/about', '/simulation'].includes(normalizedPath)
    || normalizedPath.startsWith('/simulation/')
    || normalizedPath.startsWith('/battle/lobby/');
  const [user, setUser] = useState<AppUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [oauthError, setOAuthError] = useState<string | null>(() => getOAuthCallbackError());
  const [showAuthModal, setShowAuthModal] = useState(() => Boolean(oauthError));
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');

  useEffect(() => {
    const pageTitles: Record<string, string> = {
      '/': '사석에서',
      '/lounge/personas': '내 페르소나 · 사석에서',
      '/lounge/guide': '이용 가이드 · 사석에서',
      '/debate': '토론 훈련',
      '/battle/new': 'AI 토론',
      '/history': '훈련 기록',
      '/argument-library': '논거 라이브러리',
      '/about': '서비스 소개',
      '/privacy': '개인정보 처리 안내',
      '/terms': '이용약관',
      '/account-deletion': '계정·데이터 삭제 안내',
      '/institution': '기관 게시판',
      '/institution/marketing': '기관 도입 안내',
      '/institution/marketing-v2': '기관 도입 안내',
      '/simulation': '페르소나 대화',
      '/simulation/personalize': '맞춤 대화 훈련',
      '/admin': '기관 관리',
      '/super-admin': '서비스 관리',
    };
    const pageTitle = pageTitles[normalizedPath]
      ?? (normalizedPath.startsWith('/lounge/') ? '사석에서'
        : normalizedPath.startsWith('/battle/lobby/') ? '토론 대기실'
        : normalizedPath.startsWith('/battle/live/') ? '실시간 토론'
          : normalizedPath.startsWith('/simulation/') ? '페르소나 대화'
            : normalizedPath.startsWith('/report/') ? '토론 리포트' : null);
    const seo = seoFor(normalizedPath);
    if (seo) applySeo(seo);
    else {
      document.head.querySelector('meta[name="robots"]')?.remove();
      document.title = pageTitle ? `${pageTitle} · 생각근육` : '생각근육 ThinkFit — 토론과 대화 훈련';
    }
  }, [normalizedPath]);

  // Ad measurement: the pixel starts once, every screen counts as a page view, and a new member counts once.
  useEffect(() => { captureFirstTouch(); captureMetaClickId(); initMetaPixel(); }, []);
  // In the app, a sign-in finished in the browser tab comes back here (nativeApp.ts).
  useEffect(() => {
    void listenForAppAuthReturn();
    void listenForPushTaps();
    void listenForIncomingCalls((room, ring, receivedAt) => openIncomingCall(room, ring, receivedAt));
  }, []);
  useEffect(() => { trackMetaPageView(); }, [pathname]);
  useEffect(() => {
    if (user && !user.isAnonymous && Date.now() - Date.parse(user.createdAt) < 7 * 86_400_000) trackMetaOnce('CompleteRegistration', user.id);
    if (user && !user.isAnonymous) void saveFirstTouch(user.id);
  }, [user]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'dark');
    localStorage.setItem('app-theme', 'dark');
    localStorage.setItem('app-language', 'ko');
    document.documentElement.lang = 'ko';
  }, []);

  useEffect(() => {
    let active = true;
    let syncSequence = 0;

    const syncCurrentUser = async () => {
      const sequence = ++syncSequence;
      try {
        const currentUser = await getCurrentUser();
        if (active && sequence === syncSequence) setUser(currentUser);
      } catch (error) {
        console.error('Auth synchronization error:', error);
        if (active && sequence === syncSequence) setUser(null);
      } finally {
        if (active && sequence === syncSequence) setAuthLoading(false);
      }
    };

    const subscription = subscribeToAuthChanges((event, session) => {
      if (event === 'SIGNED_OUT') {
        syncSequence += 1;
        setUser(null);
        setAuthLoading(false);
        return;
      }

      if (event === 'INITIAL_SESSION' && !session) {
        setUser(null);
        setAuthLoading(false);
        return;
      }

      if (session && (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'USER_UPDATED')) {
        // Supabase advises deferring follow-up auth calls outside its state-change callback.
        window.setTimeout(() => {
          if (active) void syncCurrentUser();
        }, 0);
      }
    });

    if (oauthError) clearOAuthCallbackError();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [oauthError]);

  const handleLogout = async () => {
    await signOut();
    setUser(null);
  };

  const requestLogin = useCallback(() => { setAuthMode('login'); setShowAuthModal(true); }, []);
  const requestSignup = useCallback(() => { setAuthMode('signup'); setShowAuthModal(true); }, []);
  const requestGuest = useCallback(async () => {
    const guestUser = await signInAsGuest();
    setUser(guestUser);
  }, []);
  const requireAuth = (content: ReactNode, allowGuest = true) => (
    <AuthenticatedRoute user={user} onLoginRequest={requestLogin} onGuestRequest={requestGuest} allowGuest={allowGuest}>
      {content}
    </AuthenticatedRoute>
  );

  // The lounge (and the app, which opens it) waits on its own dark brown, so the start is one colour from the splash on (2026-11-08).
  const loungeRoute = normalizedPath === '/' || normalizedPath.startsWith('/lounge') || Boolean(seoGuideByPath(normalizedPath));
  const waitingForCall = Boolean(incomingLoungeRing(normalizedPath.split('/')[2], search));
  const loungeWaiting = <div role="status" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100dvh', background: '#1a110d', color: '#b39d88', fontSize: 14 }}>{waitingForCall ? '음성모드 연결중…' : '화면을 준비하고 있습니다...'}</div>;

  if (authLoading) {
    if (loungeRoute) return loungeWaiting;
    return <div className={isHomeRoute ? 'thinkfit-home home-route' : undefined} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: 'var(--text-muted)' }}>화면을 준비하고 있습니다...</div>;
  }

  return (
    <div className={isHomeRoute ? 'thinkfit-home home-route' : undefined} style={isHomeRoute ? undefined : { display: 'contents' }}>
      <Suspense fallback={loungeRoute ? loungeWaiting : <div className="app-container live-login-gate">화면을 준비하고 있습니다...</div>}>
      <Routes>
        <Route path="/" element={<LoungePage user={user} onGuestRequest={requestGuest} onLoginRequest={requestLogin} onSignupRequest={requestSignup} onUserUpdate={setUser} onLogout={handleLogout} />} />
        <Route
          path="/debate"
          element={requireAuth(<LandingPage user={user} onLoginRequest={requestLogin} onLogout={handleLogout} onUserUpdate={setUser} />)}
        />
        <Route path="/battle/new" element={requireAuth(user ? <Arena user={user} onLoginRequest={requestLogin} /> : null)} />
        <Route
          path="/battle/lobby/:roomId"
          element={requireAuth(<DebateLobbyPage user={user} onLoginRequest={requestLogin} />)}
        />
        <Route
          path="/battle/live/:roomId"
          element={requireAuth(<LiveDebateRoom user={user} onLoginRequest={requestLogin} />)}
        />
        <Route path="/history" element={requireAuth(<HistoryPage user={user} onLoginRequest={requestLogin} />)} />
        <Route path="/lounge" element={<LoungeHomeRedirect />} />
        <Route path="/lounge/spaces/:spaceId/:entry" element={<LoungePage user={user} onGuestRequest={requestGuest} onLoginRequest={requestLogin} onSignupRequest={requestSignup} onUserUpdate={setUser} onLogout={handleLogout} />} />
        <Route path="/lounge/spaces/:spaceId" element={<LoungePage user={user} onGuestRequest={requestGuest} onLoginRequest={requestLogin} onSignupRequest={requestSignup} onUserUpdate={setUser} onLogout={handleLogout} />} />
        <Route path="/lounge/create" element={<LoungePage user={user} onGuestRequest={requestGuest} onLoginRequest={requestLogin} onSignupRequest={requestSignup} onUserUpdate={setUser} onLogout={handleLogout} />} />
        <Route path="/lounge/create/:editId" element={<LoungePage user={user} onGuestRequest={requestGuest} onLoginRequest={requestLogin} onSignupRequest={requestSignup} onUserUpdate={setUser} onLogout={handleLogout} />} />
        <Route path="/lounge/payment" element={<LoungePaymentResult />} />
        <Route path="/lounge/personas" element={<LoungePersonaPage user={user} onLoginRequest={requestLogin} />} />
        <Route path="/lounge/characters/:characterId" element={<LoungePage user={user} onGuestRequest={requestGuest} onLoginRequest={requestLogin} onSignupRequest={requestSignup} onUserUpdate={setUser} onLogout={handleLogout} />} />
        <Route path="/lounge/:roomId" element={<LoungePage user={user} onGuestRequest={requestGuest} onLoginRequest={requestLogin} onSignupRequest={requestSignup} onUserUpdate={setUser} onLogout={handleLogout} />} />
        <Route path="/report/:shareId" element={<SharedReportPage />} />
        <Route path="/argument-library" element={requireAuth(<ArgumentLibraryPage />)} />
        {seoGuides.map(guide => <Route key={guide.path} path={guide.path} element={<SeoGuidePage />} />)}
        <Route path="/about" element={<AboutPage />} />
        <Route path="/privacy" element={<LegalPage kind="privacy" />} />
        <Route path="/terms" element={<LegalPage kind="terms" />} />
        <Route path="/account-deletion" element={<LegalPage kind="deletion" />} />
        <Route path="/institution" element={requireAuth(<InstitutionTopicsPage user={user} onLoginRequest={requestLogin} />, false)} />
        <Route path="/institution/marketing" element={<B2BMarketingPage />} />
        <Route path="/institution/marketing-v2" element={<B2BMarketingV2Page />} />
        <Route path="/simulation" element={requireAuth(<SimulationHubPage user={user} onLoginRequest={requestLogin} />)} />
        <Route path="/simulation/personalize" element={requireAuth(user ? <PersonalTrainingPage user={user} /> : null)} />
        <Route path="/simulation/:missionId" element={requireAuth(user ? <SimulationSessionPage user={user} /> : null)} />
        <Route path="/admin" element={requireAuth(<AdminDashboard />, false)} />
        <Route path="/super-admin" element={isSuperAdminUser(user) ? <SuperAdminDashboard /> : <Navigate to="/" replace />} />
        <Route path="/super-admin/lounge-knowledge" element={isSuperAdminUser(user) ? <LoungeKnowledgePage /> : <Navigate to="/" replace />} />
      </Routes>
      </Suspense>

      {user && !user.isAnonymous && !showAuthModal && (normalizedPath === '/' || normalizedPath.startsWith('/lounge')) && !isLoungeProfileComplete(user) && (
        <ProfileCompletionDialog user={user} onSaved={setUser} onLogout={handleLogout} />
      )}

      {/* The beta tester call: on the lounge's front pages only, never over a sign-in or a conversation. */}
      <AppPushBanner />
      <BetaRecruitPopup blocked={showAuthModal || !['/', '/lounge/about', '/lounge/guide', '/lounge/pricing'].includes(normalizedPath) || Boolean(user && !user.isAnonymous && (normalizedPath === '/' || normalizedPath.startsWith('/lounge')) && !isLoungeProfileComplete(user))} />

      {showAuthModal && (
        <AuthModal
          onClose={() => {
            setShowAuthModal(false);
            setOAuthError(null);
          }}
          onAuthenticated={authenticatedUser => {
            setUser(authenticatedUser);
            setOAuthError(null);
          }}
          initialError={oauthError}
          initialMode={authMode}
          context={normalizedPath === '/' || normalizedPath.startsWith('/lounge') ? 'lounge' : 'training'}
          language="ko"
        />
      )}
    </div>
  );
}

export default App;
