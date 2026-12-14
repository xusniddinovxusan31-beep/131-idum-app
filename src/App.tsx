import { ReactNode, Suspense, lazy, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { MailCheck, RefreshCw, ShieldAlert } from 'lucide-react';
import { AuthPortal } from './components/AuthPortal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/PWAControls';
import { WinterSnowOverlay } from './components/WinterSnowOverlay';
import { ThemeProvider } from './context/ThemeContext';
import { WinterSeasonProvider } from './context/WinterSeasonContext';
import { LanguageCode } from './data/homepageContent';
import { OperationType, auth, db, handleFirestoreError } from './firebase/config';

// Lazy-load heavy role portals, game widget, and chat assistant so the public homepage stays compact
const NewYearGameWidget = lazy(() =>
  import('./components/NewYearGameWidget').then((m) => ({ default: m.NewYearGameWidget }))
);
const MentorAIChatWidget = lazy(() =>
  import('./components/MentorAIChatWidget').then((m) => ({ default: m.MentorAIChatWidget }))
);
const AdminPortal = lazy(() =>
  import('./pages/admin/AdminPortal').then((m) => ({ default: m.AdminPortal }))
);
const InspectorPortal = lazy(() =>
  import('./pages/inspector/InspectorPortal').then((m) => ({ default: m.InspectorPortal }))
);
const ParentPortal = lazy(() =>
  import('./pages/parent/ParentPortal').then((m) => ({ default: m.ParentPortal }))
);
const StudentPortal = lazy(() =>
  import('./pages/student/StudentPortal').then((m) => ({ default: m.StudentPortal }))
);
const TeacherPortal = lazy(() =>
  import('./pages/teacher/TeacherPortal').then((m) => ({ default: m.TeacherPortal }))
);
import {
  checkAdminRegistryAccess,
  refreshCurrentUserVerification,
  resolveSignedInProfile,
  sendVerificationEmailToCurrentUser,
  signInWithGooglePopup,
  signOutAccount,
} from './services/schoolService';
import { UserAccount } from './types/school';

function getInitialLanguage(): LanguageCode {
  try {
    const saved = window.localStorage.getItem('131idum_lang');
    if (saved === 'uz' || saved === 'ru' || saved === 'en') {
      return saved;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'uz';
}

function SchoolPlatformRouter() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserAccount | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [adminRegistryVerified, setAdminRegistryVerified] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [lang, setLang] = useState<LanguageCode>(() => getInitialLanguage());

  const handleLanguageChange = (nextLang: LanguageCode) => {
    setLang(nextLang);
    try {
      window.localStorage.setItem('131idum_lang', nextLang);
    } catch {
      // Ignore storage write errors
    }
  };

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      setFirebaseUser(user);
      setVerifyNotice(null);
      if (!user) {
        setProfile(null);
        setAdminRegistryVerified(false);
        setAuthReady(true);
        setProfileLoading(false);
        return;
      }

      setProfileLoading(true);
      try {
        const resolved = await resolveSignedInProfile(user);
        setProfile(resolved);

        if (resolved?.role === 'admin' && resolved.status === 'approved') {
          const hasAccess = await checkAdminRegistryAccess(user);
          setAdminRegistryVerified(hasAccess);
        } else {
          setAdminRegistryVerified(false);
        }

        setAuthReady(true);

        // Live sync user profile so approval/class updates take effect immediately
        unsubProfile = onSnapshot(
          doc(db, 'users', user.uid),
          async (snap) => {
            if (snap.exists()) {
              const updated = snap.data() as UserAccount;
              setProfile(updated);
              if (updated.role === 'admin' && updated.status === 'approved' && auth.currentUser) {
                const hasAccess = await checkAdminRegistryAccess(auth.currentUser);
                setAdminRegistryVerified(hasAccess);
              }
            }
          },
          (err) => handleFirestoreError(err, OperationType.GET, `users/${user.uid}`)
        );
      } catch (err) {
        console.error('Auth profile resolution error:', err);
        setAuthReady(true);
      } finally {
        setProfileLoading(false);
      }
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  if (!authReady || profileLoading) {
    return (
      <WinterSeasonProvider uid={firebaseUser?.uid || null}>
        <WinterSnowOverlay />
        <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center p-6 text-[var(--text)]">
          <div className="w-10 h-10 border-4 border-[var(--accent)] border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-sm font-medium text-[var(--text-muted)]">
            131-IDUM tizimi yuklanmoqda...
          </p>
        </div>
      </WinterSeasonProvider>
    );
  }

  let activeView: ReactNode;

  if (!firebaseUser || !profile || profile.status !== 'approved') {
    activeView = (
      <AuthPortal
        firebaseUser={firebaseUser}
        profile={profile}
        onProfileCreated={(created) => setProfile(created)}
        lang={lang}
        onChangeLang={handleLanguageChange}
      />
    );
  } else if (profile.role === 'admin') {
    if (!adminRegistryVerified && !firebaseUser.emailVerified) {
      activeView = (
        <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center p-6 text-[var(--text)]">
          <div className="w-full max-w-md bg-[var(--surface)] rounded-[24px] shadow-[var(--shadow-2)] border border-[var(--border)] p-6 sm:p-7 space-y-5">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-[12px] bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] border border-[color-mix(in_srgb,var(--accent)_35%,transparent)] flex items-center justify-center shrink-0">
                <ShieldAlert className="w-6 h-6 text-[var(--accent)]" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-[var(--text)]">
                  Administrator emailini tasdiqlash zarur
                </h1>
                <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                  Kirgan hisobingiz ({firebaseUser.email || profile.email}) hozircha{' '}
                  <span className="font-mono font-semibold text-[var(--accent)]">emailVerified: false</span>{' '}
                  holatida. Xavfsizlik qoidalariga ko‘ra administrator huquqlari (jumladan davomatni yozish) uchun email tasdiqlanishi talab etiladi.
                </p>
              </div>
            </div>

            {verifyNotice && (
              <div
                className={`p-3 rounded-xl text-xs font-medium border ${
                  verifyNotice.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                {verifyNotice.text}
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={verifyBusy}
                onClick={async () => {
                  setVerifyBusy(true);
                  setVerifyNotice(null);
                  try {
                    await sendVerificationEmailToCurrentUser();
                    setVerifyNotice({
                      type: 'success',
                      text: `Tasdiqlash havolasi ${firebaseUser.email} manziliga yuborildi. Pochtangizni ochib havolani bosing, so‘ng «Tasdiqladim, qayta tekshirish» tugmasini bosing.`,
                    });
                  } catch (err) {
                    setVerifyNotice({
                      type: 'error',
                      text: err instanceof Error ? err.message : 'Xat yuborishda xatolik yuz berdi.',
                    });
                  } finally {
                    setVerifyBusy(false);
                  }
                }}
                className="w-full py-2.5 px-4 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-sm font-bold disabled:opacity-50 inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MailCheck className="w-4 h-4" />
                Tasdiqlash xatini yuborish
              </button>

              <button
                type="button"
                disabled={verifyBusy}
                onClick={async () => {
                  setVerifyBusy(true);
                  setVerifyNotice(null);
                  try {
                    const res = await refreshCurrentUserVerification();
                    if (auth.currentUser) {
                      setFirebaseUser(auth.currentUser);
                      const hasAccess = await checkAdminRegistryAccess(auth.currentUser);
                      setAdminRegistryVerified(hasAccess);
                      if (res.profile) setProfile(res.profile);
                      if (!res.emailVerified && !hasAccess) {
                        setVerifyNotice({
                          type: 'error',
                          text: 'Email hali tasdiqlanmagan. Pochtangizdagi havolani bosganingizdan so‘ng qayta urinib ko‘ring.',
                        });
                      }
                    }
                  } catch (err) {
                    setVerifyNotice({
                      type: 'error',
                      text: err instanceof Error ? err.message : 'Holatni tekshirishda xatolik yuz berdi.',
                    });
                  } finally {
                    setVerifyBusy(false);
                  }
                }}
                className="w-full py-2.5 px-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm font-semibold hover:border-[var(--accent)] disabled:opacity-50 inline-flex items-center justify-center gap-2 transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${verifyBusy ? 'animate-spin' : ''}`} />
                Tasdiqladim, qayta tekshirish
              </button>

              <button
                type="button"
                disabled={verifyBusy}
                onClick={async () => {
                  setVerifyBusy(true);
                  setVerifyNotice(null);
                  try {
                    const user = await signInWithGooglePopup();
                    const resolved = await resolveSignedInProfile(user);
                    const hasAccess = await checkAdminRegistryAccess(user);
                    setFirebaseUser(user);
                    if (resolved) setProfile(resolved);
                    setAdminRegistryVerified(hasAccess);
                  } catch (err) {
                    setVerifyNotice({
                      type: 'error',
                      text: err instanceof Error ? err.message : 'Google bilan kirishda xatolik yuz berdi.',
                    });
                  } finally {
                    setVerifyBusy(false);
                  }
                }}
                className="w-full py-2.5 px-4 rounded-[12px] border border-[color-mix(in_srgb,var(--accent)_40%,var(--border))] bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] text-[var(--text)] text-sm font-semibold hover:bg-[color-mix(in_srgb,var(--accent)_16%,transparent)] disabled:opacity-50 transition-colors"
              >
                Google bilan qayta kirish
              </button>

              <button
                type="button"
                disabled={verifyBusy}
                onClick={() => signOutAccount()}
                className="w-full py-2 px-4 rounded-[12px] text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
              >
                Tizimdan chiqish
              </button>
            </div>
          </div>
        </div>
      );
    } else {
      activeView = <AdminPortal profile={profile} />;
    }
  } else if (profile.role === 'teacher') {
    activeView = <TeacherPortal profile={profile} />;
  } else if (profile.role === 'inspector') {
    activeView = <InspectorPortal profile={profile} />;
  } else if (profile.role === 'parent') {
    activeView = <ParentPortal profile={profile} />;
  } else {
    activeView = <StudentPortal profile={profile} />;
  }

  return (
    <WinterSeasonProvider uid={firebaseUser?.uid || null}>
      <WinterSnowOverlay />
      <Suspense
        fallback={
          <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center p-6 text-[var(--text)]">
            <div className="w-10 h-10 border-4 border-[var(--accent)] border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-sm font-medium text-[var(--text-muted)]">Kabinet yuklanmoqda...</p>
          </div>
        }
      >
        {activeView}
      </Suspense>
      <OfflineIndicator lang={lang} />
      <Suspense fallback={null}>
        <NewYearGameWidget
          uid={firebaseUser?.uid || null}
          studentProfile={
            profile?.role === 'student' && profile?.status === 'approved' ? profile : null
          }
        />
      </Suspense>
      <Suspense fallback={null}>
        <MentorAIChatWidget
          uid={firebaseUser?.uid || null}
          userName={profile ? `${profile.firstName} ${profile.lastName}`.trim() : undefined}
          firstName={profile?.firstName}
          className={profile?.className || profile?.childClassName}
          userRole={profile?.role}
          preparingSubjects={profile?.preparingSubjects}
          targetUniversity={profile?.targetUniversity}
          careerInterests={profile?.careerInterests}
          lang={lang}
        />
      </Suspense>
    </WinterSeasonProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <SchoolPlatformRouter />
      </ThemeProvider>
    </ErrorBoundary>
  );
}
