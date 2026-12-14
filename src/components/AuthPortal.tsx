import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  GraduationCap,
  HelpCircle,
  KeyRound,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Phone,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Snowflake,
  Sun,
  User as UserIcon,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { SchoolHomeLanding } from './SchoolHomeLanding';
import { PWAInstallButton } from './PWAControls';
import { useTheme } from '../context/ThemeContext';
import { useWinterSeason } from '../context/WinterSeasonContext';
import { STANDARD_PUBLIC_CLASSES } from '../data/standardClasses';
import {
  createPendingParentDocs,
  createPendingStudentDocs,
  fetchHomepagePublicData,
  fetchPublicClasses,
  HomepagePublicData,
  registerParentWithPassword,
  registerStudentWithPassword,
  signInWithCredentials,
  signInWithGooglePopup,
  signOutAccount,
  submitPasswordResetRequest,
  TELEGRAM_CHANNEL_URL,
} from '../services/schoolService';
import { AUTH_COPY, HOMEPAGE_COPY, LanguageCode, ShowcaseTabId } from '../data/homepageContent';
import { PasswordResetMethod, PublicClass, TelegramPostItem, UserAccount, UserRole } from '../types/school';

const AllNewsPage = lazy(() =>
  import('../pages/public/AllNewsPage').then((m) => ({ default: m.AllNewsPage }))
);
const LegalPage = lazy(() =>
  import('../pages/public/LegalPage').then((m) => ({ default: m.LegalPage }))
);

const CREST_IMAGE = '/logo-131idum.svg';

type PublicRoute = 'home' | 'news' | 'privacy' | 'terms';

function resolvePublicRouteFromPath(pathname: string): PublicRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/yangiliklar') return 'news';
  if (clean === '/maxfiylik') return 'privacy';
  if (clean === '/foydalanish-shartlari') return 'terms';
  return 'home';
}

function routeToPathname(route: PublicRoute): string {
  if (route === 'news') return '/yangiliklar';
  if (route === 'privacy') return '/maxfiylik';
  if (route === 'terms') return '/foydalanish-shartlari';
  return '/';
}

const LANGUAGE_OPTIONS: {
  code: LanguageCode;
  label: string;
  available: boolean;
}[] = [
  { code: 'uz', label: 'O‘zbekcha', available: true },
  { code: 'ru', label: 'Русский', available: true },
  { code: 'en', label: 'English', available: true },
];

const FlagCircleIcon: React.FC<{ code: LanguageCode; className?: string }> = ({
  code,
  className = 'w-6 h-6',
}) => {
  if (code === 'ru') {
    return (
      <svg viewBox="0 0 24 24" className={`${className} rounded-full shrink-0`} aria-hidden="true">
        <clipPath id="flag-ru-clip">
          <circle cx="12" cy="12" r="12" />
        </clipPath>
        <g clipPath="url(#flag-ru-clip)">
          <rect width="24" height="8" y="0" fill="#FFFFFF" />
          <rect width="24" height="8" y="8" fill="#0039A6" />
          <rect width="24" height="8" y="16" fill="#D52B1E" />
        </g>
      </svg>
    );
  }
  if (code === 'en') {
    return (
      <svg viewBox="0 0 24 24" className={`${className} rounded-full shrink-0`} aria-hidden="true">
        <clipPath id="flag-en-clip">
          <circle cx="12" cy="12" r="12" />
        </clipPath>
        <g clipPath="url(#flag-en-clip)">
          <rect width="24" height="24" fill="#012169" />
          <path d="M0 0 L24 24 M24 0 L0 24" stroke="#FFFFFF" strokeWidth="4" />
          <path d="M0 0 L24 24 M24 0 L0 24" stroke="#C8102E" strokeWidth="2" />
          <path d="M12 0 V24 M0 12 H24" stroke="#FFFFFF" strokeWidth="6" />
          <path d="M12 0 V24 M0 12 H24" stroke="#C8102E" strokeWidth="3.5" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={`${className} rounded-full shrink-0`} aria-hidden="true">
      <clipPath id="flag-uz-clip">
        <circle cx="12" cy="12" r="12" />
      </clipPath>
      <g clipPath="url(#flag-uz-clip)">
        <rect width="24" height="7.5" y="0" fill="#0099B5" />
        <rect width="24" height="1" y="7.5" fill="#CE1126" />
        <rect width="24" height="7" y="8.5" fill="#FFFFFF" />
        <rect width="24" height="1" y="15.5" fill="#CE1126" />
        <rect width="24" height="7.5" y="16.5" fill="#1EB53A" />
        <circle cx="6.2" cy="4.2" r="2" fill="#FFFFFF" />
        <circle cx="7.0" cy="4.2" r="1.65" fill="#0099B5" />
        <circle cx="10.2" cy="3.2" r="0.45" fill="#FFFFFF" />
        <circle cx="12.0" cy="3.2" r="0.45" fill="#FFFFFF" />
        <circle cx="13.8" cy="3.2" r="0.45" fill="#FFFFFF" />
        <circle cx="10.2" cy="5.0" r="0.45" fill="#FFFFFF" />
        <circle cx="12.0" cy="5.0" r="0.45" fill="#FFFFFF" />
        <circle cx="13.8" cy="5.0" r="0.45" fill="#FFFFFF" />
      </g>
    </svg>
  );
};

interface AuthPortalProps {
  firebaseUser: User | null;
  profile: UserAccount | null;
  onProfileCreated: (profile: UserAccount) => void;
  lang?: LanguageCode;
  onChangeLang?: (lang: LanguageCode) => void;
}

const ROLE_CARDS: {
  role: UserRole;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
}[] = [
  {
    role: 'student',
    title: 'O‘quvchi',
    subtitle: 'Dars jadvali, baholar va xulq-atvor kabineti',
    icon: GraduationCap,
    accentClass: '',
  },
  {
    role: 'teacher',
    title: 'O‘qituvchi',
    subtitle: 'Sinflar faolligini baholash va intizom nazorati',
    icon: BookOpen,
    accentClass: '',
  },
  {
    role: 'admin',
    title: 'Admin',
    subtitle: 'Maktab, sinflar, foydalanuvchilar va jadvallar',
    icon: Shield,
    accentClass: '',
  },
  {
    role: 'inspector',
    title: 'Profilaktika inspektori',
    subtitle: 'Tasdiqlangan profilaktik holatlar va bildirishnomalar',
    icon: ShieldAlert,
    accentClass: '',
  },
  {
    role: 'parent',
    title: 'Ota-ona',
    subtitle: 'Farzand baholari, davomat va sinf rahbariga ma’lumotnoma',
    icon: Users,
    accentClass: '',
  },
];

export const AuthPortal: React.FC<AuthPortalProps> = ({
  firebaseUser,
  profile,
  onProfileCreated,
  lang,
  onChangeLang,
}) => {
  const [selectedPortal, setSelectedPortal] = useState<UserRole | null>(null);
  const [studentMode, setStudentMode] = useState<'login' | 'register'>('login');
  const [classes, setClasses] = useState<PublicClass[]>([]);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [homepageData, setHomepageData] = useState<HomepagePublicData>({
    stats: { studentsCount: null, teachersCount: null, classesCount: null },
    news: [],
    events: [],
  });
  const [loadingHomepage, setLoadingHomepage] = useState(true);

  // Login form state
  const [loginInput, setLoginInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Student & Parent registration form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [parentChildName, setParentChildName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [regLogin, setRegLogin] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Google completion state
  const [googleRegRole, setGoogleRegRole] = useState<'student' | 'parent'>('student');
  const [googleFirstName, setGoogleFirstName] = useState('');
  const [googleLastName, setGoogleLastName] = useState('');
  const [googleClassId, setGoogleClassId] = useState('');
  const [googleChildName, setGoogleChildName] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showConsoleGuide, setShowConsoleGuide] = useState(false);

  // Forgot Password / Support Modal state
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [resetRole, setResetRole] = useState<UserRole>('student');
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetPhone, setResetPhone] = useState('');
  const [resetMethod, setResetMethod] = useState<PasswordResetMethod>('admin');
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState<{
    id: string;
    method: PasswordResetMethod;
    emailResetSent: boolean;
  } | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [publicRoute, setPublicRoute] = useState<PublicRoute>(() =>
    typeof window !== 'undefined' ? resolvePublicRouteFromPath(window.location.pathname) : 'home'
  );
  const [preloadedNews, setPreloadedNews] = useState<TelegramPostItem[]>([]);
  const [pendingScrollId, setPendingScrollId] = useState<string | null>(null);
  const [highlightPortals, setHighlightPortals] = useState(false);

  // Language switcher, accessibility font scale & Profile auth modal state
  const [internalLanguage, setInternalLanguage] = useState<LanguageCode>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('131idum_lang');
      if (saved === 'uz' || saved === 'ru' || saved === 'en') return saved;
    }
    return 'uz';
  });
  const selectedLanguage = lang ?? internalLanguage;
  const setSelectedLanguage = (nextLang: LanguageCode) => {
    setInternalLanguage(nextLang);
    onChangeLang?.(nextLang);
  };
  const { theme, toggleTheme, fontScale, cycleFontScale } = useTheme();
  const { newYearMode } = useWinterSeason();
  const [activeShowcaseTab, setActiveShowcaseTab] = useState<ShowcaseTabId>('live-system');
  const [activeSectionId, setActiveSectionId] = useState<string>('bosh-sahifa');
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [modalAuthMode, setModalAuthMode] = useState<'login' | 'register'>('login');
  const [modalRole, setModalRole] = useState<UserRole>('student');

  useEffect(() => {
    try {
      window.localStorage.setItem('131idum_lang', selectedLanguage);
    } catch {
      // ignore storage errors
    }
  }, [selectedLanguage]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Scroll-spy for active header underline on homepage sections
  useEffect(() => {
    if (publicRoute !== 'home' || selectedPortal !== null) return;
    if (typeof IntersectionObserver === 'undefined') return;
    const ids = ['bosh-sahifa', 'imkoniyatlar', 'kabinetlar', 'yangiliklar', 'aloqa'];
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (els.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSectionId(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35] }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [publicRoute, selectedPortal]);

  useEffect(() => {
    const onPopState = () => {
      setPublicRoute(resolvePublicRouteFromPath(window.location.pathname));
      setMobileNavOpen(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileNavOpen]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const list = await fetchPublicClasses();
        if (active) {
          const finalClasses = list.length > 0 ? list : STANDARD_PUBLIC_CLASSES;
          setClasses(finalClasses);
          if (finalClasses.length > 0) {
            setSelectedClassId(finalClasses[0].id);
            setGoogleClassId(finalClasses[0].id);
          }
        }
      } catch (err) {
        console.error('Failed to load classes:', err);
        if (active) {
          setClasses(STANDARD_PUBLIC_CLASSES);
          setSelectedClassId(STANDARD_PUBLIC_CLASSES[0].id);
          setGoogleClassId(STANDARD_PUBLIC_CLASSES[0].id);
        }
      } finally {
        if (active) setLoadingClasses(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await fetchHomepagePublicData();
        if (active) {
          setHomepageData(data);
        }
      } catch (err) {
        console.error('Failed to load homepage data:', err);
      } finally {
        if (active) setLoadingHomepage(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (firebaseUser && !profile) {
      const parts = (firebaseUser.displayName || '').trim().split(/\s+/);
      setGoogleFirstName(parts[0] || '');
      setGoogleLastName(parts.slice(1).join(' ') || '');
    }
  }, [firebaseUser, profile]);

  const t = HOMEPAGE_COPY[selectedLanguage];
  const a = AUTH_COPY[selectedLanguage];

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    const msg = err instanceof Error ? err.message : String(err);
    if (code === 'auth/operation-not-allowed') {
      setShowConsoleGuide(true);
      return a.errors.operationNotAllowed;
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return a.errors.invalidCredential;
    }
    if (code === 'auth/email-already-in-use') {
      return a.errors.emailInUse;
    }
    if (code === 'auth/weak-password') {
      return a.errors.weakPassword;
    }
    if (code === 'auth/popup-closed-by-user') {
      return a.errors.popupClosed;
    }
    return msg;
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setShowConsoleGuide(false);
    if (!loginInput.trim() || !passwordInput) {
      setErrorMsg(a.errors.missingLoginPassword);
      return;
    }
    setSubmitting(true);
    try {
      await signInWithCredentials(loginInput, passwordInput);
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setShowConsoleGuide(false);
    setSubmitting(true);
    try {
      await signInWithGooglePopup();
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleStudentRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setShowConsoleGuide(false);
    const cls = classes.find((c) => c.id === selectedClassId);
    if (!firstName.trim() || !lastName.trim() || !cls || !regLogin.trim() || regPassword.length < 6) {
      setErrorMsg(a.errors.missingStudentFields);
      return;
    }
    setSubmitting(true);
    try {
      const created = await registerStudentWithPassword({
        firstName,
        lastName,
        classId: cls.id,
        className: cls.name,
        login: regLogin,
        password: regPassword,
      });
      onProfileCreated(created);
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleParentRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setShowConsoleGuide(false);
    const cls = classes.find((c) => c.id === selectedClassId);
    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !cls ||
      parentChildName.trim().length < 2 ||
      !regLogin.trim() ||
      regPassword.length < 6
    ) {
      setErrorMsg(a.errors.missingParentFields);
      return;
    }
    setSubmitting(true);
    try {
      const created = await registerParentWithPassword({
        firstName,
        lastName,
        childClassId: cls.id,
        childClassName: cls.name,
        childStudentName: parentChildName,
        phone: parentPhone,
        login: regLogin,
        password: regPassword,
      });
      onProfileCreated(created);
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteGoogleRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setErrorMsg(null);
    const cls = classes.find((c) => c.id === googleClassId);
    if (!googleFirstName.trim() || !googleLastName.trim() || !cls) {
      setErrorMsg(a.errors.missingGoogleFields);
      return;
    }
    if (googleRegRole === 'parent' && googleChildName.trim().length < 2) {
      setErrorMsg(a.errors.missingGoogleChild);
      return;
    }
    setSubmitting(true);
    try {
      const created =
        googleRegRole === 'parent'
          ? await createPendingParentDocs(firebaseUser, {
              firstName: googleFirstName,
              lastName: googleLastName,
              childClassId: cls.id,
              childClassName: cls.name,
              childStudentName: googleChildName,
              login: firebaseUser.email || firebaseUser.uid,
              email: firebaseUser.email || `${firebaseUser.uid}@131idum.uz`,
            })
          : await createPendingStudentDocs(firebaseUser, {
              firstName: googleFirstName,
              lastName: googleLastName,
              classId: cls.id,
              className: cls.name,
              login: firebaseUser.email || firebaseUser.uid,
              email: firebaseUser.email || `${firebaseUser.uid}@131idum.uz`,
            });
      onProfileCreated(created);
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const openForgotPasswordModal = (roleForReset?: UserRole | null) => {
    setResetRole(roleForReset || selectedPortal || 'student');
    setResetIdentifier(loginInput.trim());
    setResetPhone('');
    setResetMethod('admin');
    setResetError(null);
    setResetSuccess(null);
    setForgotModalOpen(true);
  };

  const handleSubmitForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);
    if (resetIdentifier.trim().length < 2) {
      setResetError(a.errors.missingResetIdentifier);
      return;
    }
    if (resetMethod === 'sms' && !resetPhone.trim() && !resetIdentifier.includes('@')) {
      setResetError(a.errors.missingResetPhone);
      return;
    }
    setResetSubmitting(true);
    try {
      const res = await submitPasswordResetRequest({
        role: resetRole,
        identifier: resetIdentifier.trim(),
        contactPhone: resetPhone.trim(),
        method: resetMethod,
      });
      setResetSuccess({
        id: res.id,
        method: resetMethod,
        emailResetSent: res.emailResetSent,
      });
    } catch (err) {
      setResetError(
        err instanceof Error ? err.message : a.errors.resetGenericError
      );
    } finally {
      setResetSubmitting(false);
    }
  };

  // Pending / Rejected Status Screen
  if (firebaseUser && profile && profile.status !== 'approved') {
    const isRejected = profile.status === 'rejected';
    return (
      <div className="min-h-screen relative flex items-center justify-center p-4 sm:p-6 bg-[var(--bg)] text-[var(--text)]">
        <div className="relative z-10 max-w-lg w-full bg-[var(--surface)] rounded-[24px] border border-[var(--border)] p-8 sm:p-10 shadow-[var(--shadow-2)]">
          <div className="flex items-center gap-4 mb-6">
            <img
              src={CREST_IMAGE}
              alt="131-IDUM logotipi"
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-[12px] object-contain shrink-0 border border-[var(--border)] bg-[var(--surface-2)] p-1"
            />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                {a.statusBanner}
              </p>
              <h1 className="text-2xl font-bold text-[var(--text)]">
                {profile.firstName} {profile.lastName}
              </h1>
            </div>
          </div>

          <div
            className={`rounded-[16px] p-5 border mb-6 ${
              isRejected
                ? 'bg-red-500/10 border-red-500/30 text-[var(--text)]'
                : 'bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] border-[color-mix(in_srgb,var(--accent)_35%,var(--border))] text-[var(--text)]'
            }`}
          >
            <div className="flex items-start gap-3">
              {isRejected ? (
                <XCircle className="w-6 h-6 text-red-500 shrink-0 mt-0.5" />
              ) : (
                <Clock className="w-6 h-6 text-[var(--accent)] shrink-0 mt-0.5" />
              )}
              <div>
                <h2 className="text-base font-bold mb-1 text-[var(--text)]">
                  {isRejected ? a.statusRejectedTitle : a.statusPendingTitle}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                  {isRejected
                    ? profile.rejectionReason || a.statusRejectedDefault
                    : profile.role === 'parent'
                      ? a.statusPendingParent(
                          profile.childStudentName || '—',
                          profile.childClassName || '—'
                        )
                      : a.statusPendingStudent(profile.className || '—')}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-sm text-[var(--text-muted)] border-t border-[var(--border)] pt-5">
            <span>
              {a.statusLabel}:{' '}
              <strong className="text-[var(--text)]">
                {isRejected ? a.statusRejectedWord : a.statusPendingWord}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => signOutAccount()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] font-semibold hover:border-[var(--accent)] transition-colors"
            >
              <LogOut className="w-4 h-4" />
              {a.signOutBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Google Sign-In user without profile yet -> Student profile completion
  if (firebaseUser && !profile) {
    return (
      <div className="min-h-screen relative flex items-center justify-center p-4 sm:p-6 bg-[var(--bg)] text-[var(--text)]">
        <div className="relative z-10 max-w-lg w-full bg-[var(--surface)] rounded-[24px] border border-[var(--border)] p-8 sm:p-10 shadow-[var(--shadow-2)]">
          <div className="flex items-center gap-4 mb-6">
            <img
              src={CREST_IMAGE}
              alt="131-IDUM logotipi"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-[12px] object-contain shrink-0 border border-[var(--border)] bg-[var(--surface-2)] p-1"
            />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                {a.googleCompleteBanner}
              </p>
              <h1 className="text-2xl font-bold text-[var(--text)]">{a.googleCompleteTitle}</h1>
            </div>
          </div>

          <p className="text-sm text-[var(--text-muted)] mb-5 leading-relaxed">
            {a.googleCompleteDesc(firebaseUser.email || firebaseUser.uid)}
          </p>

          <div className="grid grid-cols-2 gap-1 p-1 bg-[var(--surface-2)] border border-[var(--border)] rounded-[12px] mb-5">
            <button
              type="button"
              onClick={() => setGoogleRegRole('student')}
              className={`py-2 px-3 rounded-[10px] text-xs font-bold transition-colors ${
                googleRegRole === 'student'
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              {a.asStudentBtn}
            </button>
            <button
              type="button"
              onClick={() => setGoogleRegRole('parent')}
              className={`py-2 px-3 rounded-[10px] text-xs font-bold transition-colors ${
                googleRegRole === 'parent'
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              {a.asParentBtn}
            </button>
          </div>

          {errorMsg && (
            <div className="mb-5 p-3.5 rounded-[12px] bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 text-sm flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleCompleteGoogleRegistration} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[var(--text)] mb-1.5">
                  {a.studentFirstName}
                </label>
                <input
                  type="text"
                  required
                  value={googleFirstName}
                  onChange={(e) => setGoogleFirstName(e.target.value)}
                  placeholder="Azizbek"
                  className="w-full px-4 py-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[var(--text)] mb-1.5">
                  {a.lastName}
                </label>
                <input
                  type="text"
                  required
                  value={googleLastName}
                  onChange={(e) => setGoogleLastName(e.target.value)}
                  placeholder="Karimov"
                  className="w-full px-4 py-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                />
              </div>
            </div>

            {googleRegRole === 'parent' && (
              <div>
                <label className="block text-sm font-semibold text-[var(--text)] mb-1.5">
                  {a.childFullName}
                </label>
                <input
                  type="text"
                  required
                  value={googleChildName}
                  onChange={(e) => setGoogleChildName(e.target.value)}
                  placeholder={a.childFullNamePlaceholder}
                  className="w-full px-4 py-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-[var(--text)] mb-1.5">
                {googleRegRole === 'parent' ? a.childClass : a.studentClass}
              </label>
              {loadingClasses ? (
                <div className="h-11 bg-[var(--surface-2)] rounded-[12px]" />
              ) : classes.length === 0 ? (
                <div className="p-3 rounded-[12px] bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] border border-[color-mix(in_srgb,var(--accent)_35%,var(--border))] text-[var(--text)] text-sm">
                  {a.noClassesNotice}
                </div>
              ) : (
                <select
                  value={googleClassId}
                  onChange={(e) => setGoogleClassId(e.target.value)}
                  className="w-full px-4 py-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex items-center justify-between pt-4 gap-3">
              <button
                type="button"
                onClick={() => signOutAccount()}
                className="px-4 py-3 rounded-[12px] border border-[var(--border)] text-[var(--text)] text-sm font-semibold hover:bg-[var(--surface-2)] transition-colors"
              >
                {a.cancelBtn}
              </button>
              <button
                type="submit"
                disabled={submitting || classes.length === 0}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-sm font-bold disabled:opacity-50 transition-colors"
              >
                {submitting ? a.submitting : a.submitForApprovalBtn}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const activeRoleMeta = ROLE_CARDS.find((r) => r.role === selectedPortal) || null;
  const primaryRoleCards = ROLE_CARDS.filter((card) => card.role !== 'parent');
  const parentRoleCard = ROLE_CARDS.find((card) => card.role === 'parent') || null;

  useEffect(() => {
    if (selectedPortal === null && publicRoute === 'home' && pendingScrollId) {
      const targetId = pendingScrollId;
      const frame = window.requestAnimationFrame(() => {
        const el = document.getElementById(targetId);
        el?.scrollIntoView({
          behavior: 'smooth',
          block: targetId === 'kabinetlar' ? 'center' : 'start',
        });
        if (targetId === 'kabinetlar') {
          setHighlightPortals(true);
          window.setTimeout(() => setHighlightPortals(false), 1300);
        }
        setPendingScrollId(null);
      });
      return () => window.cancelAnimationFrame(frame);
    }
  }, [selectedPortal, publicRoute, pendingScrollId]);

  const navigatePublicRoute = (route: PublicRoute, posts?: TelegramPostItem[]) => {
    setMobileNavOpen(false);
    setLangDropdownOpen(false);
    setSelectedPortal(null);
    setErrorMsg(null);
    setShowConsoleGuide(false);
    if (posts && posts.length > 0) {
      setPreloadedNews(posts);
    }
    const nextPath = routeToPathname(route);
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPublicRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToSection = (sectionId: string) => {
    setMobileNavOpen(false);
    if (selectedPortal !== null || publicRoute !== 'home') {
      setSelectedPortal(null);
      setErrorMsg(null);
      setShowConsoleGuide(false);
      if (publicRoute !== 'home') {
        if (typeof window !== 'undefined') {
          window.history.pushState({}, '', '/');
        }
        setPublicRoute('home');
      }
      setPendingScrollId(sectionId);
      return;
    }
    const el = document.getElementById(sectionId);
    el?.scrollIntoView({
      behavior: 'smooth',
      block: sectionId === 'kabinetlar' ? 'center' : 'start',
    });
    if (sectionId === 'kabinetlar') {
      setHighlightPortals(true);
      window.setTimeout(() => setHighlightPortals(false), 1300);
    }
  };

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(event.target as Node)) {
        setLangDropdownOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLangDropdownOpen(false);
        if (mobileNavOpen) {
          setMobileNavOpen(false);
        }
        if (forgotModalOpen) {
          setForgotModalOpen(false);
        } else if (profileModalOpen) {
          setProfileModalOpen(false);
        }
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [forgotModalOpen, profileModalOpen, mobileNavOpen]);

  const openProfileModal = (initialMode: 'login' | 'register' = 'login') => {
    setMobileNavOpen(false);
    setLangDropdownOpen(false);
    setErrorMsg(null);
    setShowConsoleGuide(false);
    setModalAuthMode(initialMode);
    if (initialMode === 'register' && modalRole !== 'student' && modalRole !== 'parent') {
      setModalRole('student');
    }
    setProfileModalOpen(true);
  };

  const openRolePortal = (role: UserRole) => {
    setMobileNavOpen(false);
    setLangDropdownOpen(false);
    setProfileModalOpen(false);
    setSelectedPortal(role);
    setStudentMode('login');
    setErrorMsg(null);
    setShowConsoleGuide(false);
    setLoginInput('');
    setPasswordInput('');
    if (role === 'parent') {
      setGoogleRegRole('parent');
    } else if (role === 'student') {
      setGoogleRegRole('student');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: { id: string; label: string }[] = [
    { id: 'bosh-sahifa', label: t.nav.home },
    { id: 'kabinetlar', label: t.nav.loginNav },
    { id: 'imkoniyatlar', label: t.nav.capabilities },
    { id: 'yangiliklar', label: t.nav.news },
    { id: 'aloqa', label: t.nav.contact },
  ];

  const openShowcaseSection = (tab: ShowcaseTabId) => {
    setActiveShowcaseTab(tab);
    navigateToSection('bugun');
  };

  return (
    <div className="min-h-screen relative overflow-x-hidden bg-[var(--bg)] text-[var(--text)] flex flex-col justify-between transition-colors duration-200">
      {/* Theme-Adaptive Glassmorphism Sticky Header */}
      <header className="fixed top-2.5 inset-x-0 z-30 px-3 sm:px-6 pointer-events-none">
        <div
          className={`max-w-7xl mx-auto pointer-events-auto rounded-2xl bg-[var(--nav-glass-bg)] backdrop-blur-md border border-[var(--nav-glass-border)] px-4 sm:px-6 lg:px-8 h-14 lg:h-16 flex items-center justify-between gap-4 lg:gap-8 text-[var(--text)] transition-all duration-200 ${
            scrolled ? 'shadow-[var(--shadow-2)]' : 'shadow-[var(--shadow-1)]'
          }`}
        >
          {/* Left Zone: Logo + Title */}
          <button
            type="button"
            onClick={() => navigatePublicRoute('home')}
            className="min-h-[40px] flex items-center gap-2.5 text-left shrink-0 rounded-[10px] pr-1"
          >
            <img
              src={CREST_IMAGE}
              alt="131-IDUM logotipi"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-[8px] object-contain shrink-0"
            />
            <span className="font-display text-base font-bold tracking-tight text-[var(--text)] whitespace-nowrap shrink-0 inline-flex items-center gap-1.5">
              <span>131-IDUM</span>
              {newYearMode && <Snowflake className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />}
            </span>
          </button>

          {/* Center Zone: Clean Single-Line Navigation with Bottom Accent Active Indicator */}
          {!activeRoleMeta && (
            <nav
              aria-label={a.navAria}
              className="hidden lg:flex items-center gap-7 text-[14px] font-medium"
            >
              {navItems.map((item) => {
                const isNavActive =
                  (publicRoute === 'news' && item.id === 'yangiliklar') ||
                  (publicRoute === 'home' && activeSectionId === item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'yangiliklar' && publicRoute === 'home') {
                        navigateToSection('yangiliklar');
                      } else {
                        navigateToSection(item.id);
                      }
                    }}
                    className={`h-14 lg:h-16 inline-flex items-center whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                      isNavActive
                        ? 'border-[var(--accent)] text-[var(--text)] font-semibold'
                        : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Right Zone: Uniform 36px (h-9) Controls Group + Single Solid Accent CTA */}
          <div className="flex items-center gap-2 shrink-0">
            {(activeRoleMeta || publicRoute !== 'home') && (
              <button
                type="button"
                onClick={() => navigatePublicRoute('home')}
                className="h-9 px-3 rounded-[10px] border border-[var(--nav-ctrl-border)] bg-[var(--nav-ctrl-bg)] hover:bg-[var(--nav-ctrl-hover)] text-[var(--text)] inline-flex items-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span className="hidden sm:inline">{t.nav.home}</span>
              </button>
            )}

            {/* Text Scale Button (100% -> 112% -> 125%) */}
            <button
              type="button"
              onClick={cycleFontScale}
              aria-label={t.nav.fontToggleLabel}
              aria-pressed={fontScale > 0}
              title={t.nav.fontToggleLabel}
              className={`h-9 min-w-[36px] px-2.5 rounded-[10px] border text-xs font-bold inline-flex items-center justify-center transition-colors shrink-0 ${
                fontScale > 0
                  ? 'border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] text-[var(--accent)]'
                  : 'border-[var(--nav-ctrl-border)] bg-[var(--nav-ctrl-bg)] hover:bg-[var(--nav-ctrl-hover)] text-[var(--text)]'
              }`}
            >
              A+{fontScale > 0 ? <span className="ml-0.5 text-[10px]">{fontScale === 1 ? '1' : '2'}</span> : ''}
            </button>

            {/* Dark / Light Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? a.lightModeLabel : a.darkModeLabel}
              aria-pressed={theme === 'dark'}
              title={theme === 'dark' ? a.lightModeLabel : a.darkModeLabel}
              className="w-9 h-9 rounded-[10px] border border-[var(--nav-ctrl-border)] bg-[var(--nav-ctrl-bg)] hover:bg-[var(--nav-ctrl-hover)] text-[var(--text)] inline-flex items-center justify-center transition-colors shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#F5B916]" />
              ) : (
                <Moon className="w-4 h-4 text-[var(--text)]" />
              )}
            </button>

            {/* Language Selector Dropdown */}
            <div className="relative" ref={langMenuRef}>
              <button
                type="button"
                onClick={() => setLangDropdownOpen((prev) => !prev)}
                aria-label={a.langMenuLabel}
                aria-expanded={langDropdownOpen}
                aria-haspopup="menu"
                className="w-9 h-9 rounded-[10px] border border-[var(--nav-ctrl-border)] bg-[var(--nav-ctrl-bg)] hover:bg-[var(--nav-ctrl-hover)] inline-flex items-center justify-center transition-colors shrink-0"
              >
                <FlagCircleIcon code={selectedLanguage} className="w-5 h-5" />
              </button>

              {langDropdownOpen && (
                <div
                  role="menu"
                  aria-label={a.langMenuAria}
                  className="absolute right-0 mt-2 w-44 rounded-[16px] bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] shadow-[var(--shadow-2)] p-1.5 z-50"
                >
                  {LANGUAGE_OPTIONS.map((langOpt) => {
                    const isActive = selectedLanguage === langOpt.code;
                    return (
                      <button
                        key={langOpt.code}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setSelectedLanguage(langOpt.code);
                          setLangDropdownOpen(false);
                        }}
                        className={`w-full min-h-[40px] flex items-center justify-between gap-2.5 px-3 py-2 rounded-[10px] text-left text-xs sm:text-sm transition-colors ${
                          isActive
                            ? 'bg-[var(--surface-2)] text-[var(--text)] font-semibold'
                            : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <FlagCircleIcon code={langOpt.code} className="w-5 h-5" />
                          <span className="truncate">{langOpt.label}</span>
                        </span>
                        {isActive && <Check className="w-4 h-4 text-[var(--accent)] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Primary Sign-In CTA (131-IDUM signature gold in both themes) */}
            <button
              type="button"
              onClick={() => openProfileModal('login')}
              aria-label={t.nav.loginAction}
              className="h-9 px-3.5 rounded-[10px] bg-[#F5B916] hover:bg-[#FFD24C] text-[#07152F] inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold transition-colors shrink-0 whitespace-nowrap"
            >
              <UserIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{t.nav.loginAction}</span>
            </button>

            {/* Mobile Hamburger Toggle */}
            {!activeRoleMeta && (
              <button
                type="button"
                onClick={() => {
                  setLangDropdownOpen(false);
                  setMobileNavOpen((prev) => !prev);
                }}
                aria-label={mobileNavOpen ? a.menuCloseLabel : a.menuOpenLabel}
                aria-expanded={mobileNavOpen}
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-[10px] border border-[var(--nav-ctrl-border)] bg-[var(--nav-ctrl-bg)] hover:bg-[var(--nav-ctrl-hover)] text-[var(--text)] transition-colors shrink-0"
              >
                {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Full-Screen Mobile Navigation Drawer (44px+ touch targets, closes on Escape) */}
      {!activeRoleMeta && mobileNavOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={a.mobileNavAria}
          className="fixed inset-0 z-50 lg:hidden bg-[var(--bg)] text-[var(--text)] flex flex-col justify-between p-6 overflow-y-auto"
        >
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
              <div className="flex items-center gap-3">
                <img
                  src={CREST_IMAGE}
                  alt="131-IDUM"
                  className="w-9 h-9 rounded-[8px] object-contain shrink-0"
                />
                <span className="font-display text-xl font-extrabold tracking-tight text-[var(--text)]">
                  131-IDUM
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label={a.menuCloseLabel}
                className="min-w-[44px] min-h-[44px] rounded-[12px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav aria-label={a.mobileNavAria} className="space-y-2">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToSection(item.id)}
                  className="w-full min-h-[48px] text-left px-4 py-3 rounded-[12px] bg-[var(--surface)] border border-[var(--border)] text-base font-semibold hover:border-[var(--accent)] transition-colors flex items-center justify-between"
                >
                  <span>{item.label}</span>
                  <ArrowRight className="w-4 h-4 text-[var(--accent)]" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => navigatePublicRoute('news')}
                className="w-full min-h-[48px] text-left px-4 py-3 rounded-[12px] bg-[var(--surface)] border border-[var(--border)] text-base font-semibold hover:border-[var(--accent)] transition-colors flex items-center justify-between"
              >
                <span>{t.news.viewAllBtn.replace(' →', '')}</span>
                <ArrowRight className="w-4 h-4 text-[var(--accent)]" />
              </button>
            </nav>

            <div className="pt-2 flex flex-wrap gap-3 text-xs">
              <button
                type="button"
                onClick={() => navigatePublicRoute('privacy')}
                className="min-h-[44px] px-3.5 py-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] font-semibold"
              >
                {t.footer.privacyLabel}
              </button>
              <button
                type="button"
                onClick={() => navigatePublicRoute('terms')}
                className="min-h-[44px] px-3.5 py-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] font-semibold"
              >
                {t.footer.termsLabel}
              </button>
            </div>
          </div>

          <div className="pt-6 border-t border-[var(--border)] space-y-3">
            <button
              type="button"
              onClick={() => openProfileModal('login')}
              className="w-full min-h-[48px] px-5 py-3 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-sm font-bold flex items-center justify-center gap-2"
            >
              <UserIcon className="w-4 h-4" />
              <span>{t.hero.primaryCta}</span>
            </button>
            <PWAInstallButton lang={selectedLanguage} variant="pill" />
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="relative z-10 w-full flex-1">
        {!activeRoleMeta ? (
          publicRoute === 'news' ? (
            <Suspense
              fallback={
                <div className="max-w-7xl mx-auto px-5 py-32 text-center text-sm text-[var(--text-muted)]">
                  {t.news.loadingMore}
                </div>
              }
            >
              <AllNewsPage
                lang={selectedLanguage}
                initialPosts={preloadedNews}
                onBackHome={() => navigatePublicRoute('home')}
              />
            </Suspense>
          ) : publicRoute === 'privacy' || publicRoute === 'terms' ? (
            <Suspense
              fallback={
                <div className="max-w-4xl mx-auto px-5 py-32 text-center text-sm text-[var(--text-muted)]">
                  ...
                </div>
              }
            >
              <LegalPage
                pageType={publicRoute}
                lang={selectedLanguage}
                onBackHome={() => navigatePublicRoute('home')}
              />
            </Suspense>
          ) : (
            <SchoolHomeLanding
              lang={selectedLanguage}
              classes={classes}
              homepageData={homepageData}
              loadingHomepage={loadingHomepage}
              highlightPortals={highlightPortals}
              activeShowcaseTab={activeShowcaseTab}
              onSelectShowcaseTab={openShowcaseSection}
              primaryRoleCards={primaryRoleCards}
              parentRoleCard={parentRoleCard}
              onNavigateSection={navigateToSection}
              onOpenLoginModal={openProfileModal}
              onOpenRolePortal={openRolePortal}
              onOpenAllNews={(posts) => navigatePublicRoute('news', posts)}
            />
          )
        ) : (
          /* Dedicated Role Login Screen */
          <div className="max-w-md mx-auto px-5 pt-28 pb-12 sm:pt-32 sm:pb-16">
            <button
              type="button"
              onClick={() => {
                setSelectedPortal(null);
                setErrorMsg(null);
                setShowConsoleGuide(false);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-[12px] bg-[var(--surface)] hover:bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] text-sm font-semibold mb-5 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 text-[var(--accent)]" />
              {a.backBtn}
            </button>

            <div className="bg-[var(--surface)] rounded-[24px] border border-[var(--border)] p-7 sm:p-9 shadow-[var(--shadow-2)]">
              {/* Role Card Header */}
              <div className="flex items-center gap-3.5 pb-5 mb-6 border-b border-[var(--border)]">
                <div className="w-12 h-12 rounded-[12px] bg-[var(--accent)] text-[var(--accent-contrast)] flex items-center justify-center shrink-0">
                  <activeRoleMeta.icon className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                    {a.portalBanner}
                  </p>
                  <h2 className="text-2xl font-extrabold text-[var(--text)] truncate">
                    {t.portals.roleTitles[activeRoleMeta.role]}
                  </h2>
                </div>
              </div>

              {/* Student & Parent Login / Registration Toggle */}
              {(selectedPortal === 'student' || selectedPortal === 'parent') && (
                <div className="grid grid-cols-2 gap-1 p-1 bg-[var(--surface-2)] border border-[var(--border)] rounded-[12px] mb-6">
                  <button
                    type="button"
                    onClick={() => {
                      setStudentMode('login');
                      setErrorMsg(null);
                    }}
                    className={`py-2.5 px-3 rounded-[10px] text-sm font-bold transition-colors ${
                      studentMode === 'login'
                        ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {a.tabLogin}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStudentMode('register');
                      setErrorMsg(null);
                    }}
                    className={`py-2.5 px-3 rounded-[10px] text-sm font-bold transition-colors ${
                      studentMode === 'register'
                        ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {a.tabRegister}
                  </button>
                </div>
              )}

              {errorMsg && (
                <div className="mb-5 p-3.5 rounded-[12px] bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 text-sm flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p>{errorMsg}</p>
                    {showConsoleGuide && <p className="text-xs opacity-90">{a.consoleGuideNote}</p>}
                  </div>
                </div>
              )}

              {selectedPortal === 'parent' && studentMode === 'register' ? (
                <form onSubmit={handleParentRegister} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-sm font-semibold text-[var(--text)] mb-1.5">
                        {a.parentFirstName}
                      </label>
                      <input
                        type="text"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Dilshod"
                        className="w-full px-4 py-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[var(--text)] mb-1.5">
                        {a.lastName}
                      </label>
                      <input
                        type="text"
                        required
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Karimov"
                        className="w-full px-4 py-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[var(--text)] mb-1.5">
                      {a.childClass}
                    </label>
                    {loadingClasses ? (
                      <div className="h-12 bg-[var(--surface-2)] rounded-[12px]" />
                    ) : (
                      <select
                        value={selectedClassId}
                        onChange={(e) => setSelectedClassId(e.target.value)}
                        className="w-full px-4 py-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      >
                        {classes.map((cls) => (
                          <option key={cls.id} value={cls.id}>
                            {cls.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[var(--text)] mb-1.5">
                      {a.childFullName}
                    </label>
                    <input
                      type="text"
                      required
                      value={parentChildName}
                      onChange={(e) => setParentChildName(e.target.value)}
                      placeholder={a.childFullNamePlaceholder}
                      className="w-full px-4 py-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[var(--text)] mb-1.5">
                      {a.phoneOptional}
                    </label>
                    <input
                      type="tel"
                      value={parentPhone}
                      onChange={(e) => setParentPhone(e.target.value)}
                      placeholder="+998 90 123 45 67"
                      className="w-full px-4 py-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[var(--text)] mb-1.5">
                      {a.loginLabel}
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      value={regLogin}
                      onChange={(e) => setRegLogin(e.target.value)}
                      placeholder="karimov_ota"
                      className="w-full px-4 py-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[var(--text)] mb-1.5">
                      {a.password}
                    </label>
                    <div className="relative">
                      <input
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder={a.minSixChars}
                        className="w-full px-4 py-3 pr-12 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword((v) => !v)}
                        aria-label={a.showPasswordAria}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)]"
                      >
                        {showRegPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || classes.length === 0}
                    className="w-full py-3.5 px-5 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-base font-bold disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <UserPlus className="w-5 h-5" />
                    {submitting ? a.submitting : a.registerAsParent}
                  </button>

                  <div className="flex items-start gap-2 text-xs text-[var(--text-muted)] bg-[var(--surface-2)] border border-[var(--border)] rounded-[12px] p-3">
                    <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                    <span>{a.parentApprovalHint}</span>
                  </div>
                </form>
              ) : selectedPortal === 'student' && studentMode === 'register' ? (
                <form onSubmit={handleStudentRegister} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-sm font-semibold text-[var(--text)] mb-1.5">
                        {a.studentFirstName}
                      </label>
                      <input
                        type="text"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Azizbek"
                        className="w-full px-4 py-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[var(--text)] mb-1.5">
                        {a.lastName}
                      </label>
                      <input
                        type="text"
                        required
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Karimov"
                        className="w-full px-4 py-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[var(--text)] mb-1.5">
                      {a.studentClass}
                    </label>
                    {loadingClasses ? (
                      <div className="h-12 bg-[var(--surface-2)] rounded-[12px]" />
                    ) : classes.length === 0 ? (
                      <div className="p-3 rounded-[12px] bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] border border-[color-mix(in_srgb,var(--accent)_35%,var(--border))] text-[var(--text)] text-xs">
                        {a.noClassesNotice}
                      </div>
                    ) : (
                      <select
                        value={selectedClassId}
                        onChange={(e) => setSelectedClassId(e.target.value)}
                        className="w-full px-4 py-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      >
                        {classes.map((cls) => (
                          <option key={cls.id} value={cls.id}>
                            {cls.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[var(--text)] mb-1.5">
                      {a.loginLabel}
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      value={regLogin}
                      onChange={(e) => setRegLogin(e.target.value)}
                      placeholder="azizbek_9a"
                      className="w-full px-4 py-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[var(--text)] mb-1.5">
                      {a.password}
                    </label>
                    <div className="relative">
                      <input
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder={a.minSixChars}
                        className="w-full px-4 py-3 pr-12 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword((v) => !v)}
                        aria-label={a.showPasswordAria}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)]"
                      >
                        {showRegPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || classes.length === 0}
                    className="w-full py-3.5 px-5 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-base font-bold disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <UserPlus className="w-5 h-5" />
                    {submitting ? a.submitting : a.registerBtn}
                  </button>

                  <div className="flex items-start gap-2 text-xs text-[var(--text-muted)] bg-[var(--surface-2)] border border-[var(--border)] rounded-[12px] p-3">
                    <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                    <span>{a.studentApprovalHint}</span>
                  </div>
                </form>
              ) : (
                <div className="space-y-5">
                  <form onSubmit={handlePasswordLogin} className="space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-[var(--text)] mb-1.5">
                        {a.loginOrEmail}
                      </label>
                      <input
                        type="text"
                        required
                        value={loginInput}
                        onChange={(e) => setLoginInput(e.target.value)}
                        placeholder={
                          selectedPortal === 'inspector'
                            ? 'inspektor_login'
                            : selectedPortal === 'teacher'
                              ? 'ustoz_login'
                              : selectedPortal === 'admin'
                                ? 'admin@131idum.uz'
                                : selectedPortal === 'parent'
                                  ? 'ota_ona_login'
                                  : 'azizbek_karimov'
                        }
                        className="w-full px-4 py-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <label className="block text-sm font-semibold text-[var(--text)]">
                          {a.password}
                        </label>
                        <button
                          type="button"
                          onClick={() => openForgotPasswordModal(selectedPortal)}
                          className="text-xs font-semibold text-[var(--accent)] hover:underline"
                        >
                          {a.forgotPassword}
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={passwordInput}
                          onChange={(e) => setPasswordInput(e.target.value)}
                          placeholder={a.passwordPlaceholder}
                          className="w-full px-4 py-3 pr-12 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={a.showPasswordAria}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)]"
                        >
                          {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3.5 px-5 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-base font-bold disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2"
                    >
                      {submitting
                        ? a.checking
                        : a.signInAsRole(t.portals.roleTitles[activeRoleMeta.role])}
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </form>

                  <div className="relative py-1">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-[var(--border)]" />
                    </div>
                    <div className="relative flex justify-center text-xs">
                      <span className="bg-[var(--surface)] px-3 text-[var(--text-muted)] font-medium">
                        {a.orWord}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={submitting}
                    className="w-full py-3 px-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm font-bold hover:border-[var(--accent)] disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2.5"
                  >
                    <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
                    {a.googleSignIn}
                  </button>

                  {selectedPortal !== 'student' && selectedPortal !== 'parent' && (
                    <div className="flex items-start gap-2 text-xs text-[var(--text-muted)] bg-[var(--surface-2)] border border-[var(--border)] rounded-[12px] p-3">
                      <UserCheck className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                      <span>
                        {a.staffSecurityRule(t.portals.roleTitles[activeRoleMeta.role])}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Footer: School info, quick links, verified contact, Telegram channel & legal pages */}
      <footer
        id="aloqa"
        className="relative z-10 border-t border-[var(--border)] bg-[var(--bg-elev)] text-[var(--text-muted)] scroll-mt-24 transition-colors"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-12 sm:py-14">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs sm:text-sm">
            {/* Brand & Description */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <img
                  src={CREST_IMAGE}
                  alt="131-IDUM logotipi"
                  className="w-8 h-8 rounded-[8px] object-contain shrink-0"
                />
                <span className="font-display font-extrabold text-[var(--text)] text-base tracking-tight">
                  131-IDUM
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                {t.footer.description}
              </p>
            </div>

            {/* Quick Navigation Links */}
            <div className="space-y-2.5">
              <p className="font-bold text-[var(--text)] text-xs uppercase tracking-wider">
                {t.footer.quickLinksTitle}
              </p>
              <ul className="space-y-1.5 text-xs">
                {navItems
                  .filter((item) => item.id !== 'aloqa')
                  .map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => navigateToSection(item.id)}
                        className="py-1 text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors"
                      >
                        {item.label}
                      </button>
                    </li>
                  ))}
                <li>
                  <button
                    type="button"
                    onClick={() => navigatePublicRoute('news')}
                    className="py-1 text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors"
                  >
                    {t.news.viewAllBtn.replace(' →', '')}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openProfileModal('login')}
                    className="py-1 font-semibold text-[var(--accent)] hover:opacity-80 transition-colors"
                  >
                    {t.hero.primaryCta}
                  </button>
                </li>
              </ul>
            </div>

            {/* Verified Address, Phone & Telegram Channel */}
            <div className="space-y-2.5">
              <p className="font-bold text-[var(--text)] text-xs uppercase tracking-wider">
                {t.footer.contactTitle}
              </p>
              <div className="flex items-start gap-2 text-xs text-[var(--text-muted)]">
                <MapPin className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                <span>{t.footer.address}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                <Phone className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <a
                  href="tel:+998712000131"
                  className="hover:text-[var(--text)] font-mono-num whitespace-nowrap"
                >
                  +998 71 200 01 31
                </a>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap">{t.footer.scheduleHours}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                <Send className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <a
                  href={TELEGRAM_CHANNEL_URL}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="hover:text-[var(--accent)] transition-colors"
                >
                  {t.footer.channelLabel}
                </a>
              </div>
              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                <Send className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <a
                  href="https://t.me/131idum_bot"
                  target="_blank"
                  rel="noreferrer noopener"
                  className="hover:text-[var(--accent)] transition-colors"
                >
                  Telegram: @131idum_bot
                </a>
              </div>
            </div>

            {/* Technical Support */}
            <div className="space-y-2.5">
              <p className="font-bold text-[var(--text)] text-xs uppercase tracking-wider">
                {t.footer.supportTitle}
              </p>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                {t.footer.supportDesc}
              </p>
              <button
                type="button"
                onClick={() => openForgotPasswordModal(selectedPortal || 'student')}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-[12px] bg-[var(--surface)] hover:bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--accent)] transition-colors whitespace-nowrap"
              >
                <HelpCircle className="w-4 h-4 shrink-0" />
                <span>{t.footer.resetBtn}</span>
              </button>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
            <p>
              © {new Date().getFullYear()} 131-IDUM. {t.footer.copyright}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigatePublicRoute('privacy')}
                className="hover:text-[var(--accent)] transition-colors"
              >
                {t.footer.privacyLabel}
              </button>
              <button
                type="button"
                onClick={() => navigatePublicRoute('terms')}
                className="hover:text-[var(--accent)] transition-colors"
              >
                {t.footer.termsLabel}
              </button>
              <span className="hidden md:inline">{t.footer.cityTag}</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Forgot Password Modal */}
      {forgotModalOpen && (
        <div className="fixed inset-0 z-50 bg-[var(--backdrop-bg)] backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[var(--surface)] text-[var(--text)] rounded-[24px] border border-[var(--border)] max-w-md w-full p-6 sm:p-7 shadow-[var(--shadow-2)]">
            <div className="flex items-start justify-between gap-3 pb-4 mb-5 border-b border-[var(--border)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[12px] bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] text-[var(--accent)] flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-[var(--text)]">
                    {a.forgotModalTitle}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">{a.forgotModalDesc}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setForgotModalOpen(false)}
                aria-label={a.closeModalAria}
                className="text-[var(--text-muted)] hover:text-[var(--text)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {resetSuccess ? (
              <div className="space-y-4">
                <div className="p-4 rounded-[12px] bg-emerald-500/10 border border-emerald-500/30 text-[var(--text)] text-sm space-y-2">
                  <div className="flex items-center gap-2 font-bold">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                    <span>{a.resetSuccessTitle}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                    {resetSuccess.method === 'admin'
                      ? a.resetSuccessAdmin
                      : resetSuccess.emailResetSent
                        ? a.resetSuccessEmail
                        : a.resetSuccessSms}
                  </p>
                  <p className="text-[11px] font-mono-num text-emerald-600 dark:text-emerald-400">
                    {a.requestNumberLabel}: #{resetSuccess.id.slice(0, 8).toUpperCase()}
                  </p>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setForgotModalOpen(false)}
                    className="px-5 py-2.5 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-sm font-bold"
                  >
                    {a.understoodBtn}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitForgotPassword} className="space-y-4">
                {resetError && (
                  <div className="p-3 rounded-[12px] bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{resetError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[var(--text)] mb-1.5">
                    {a.userRoleLabel}
                  </label>
                  <select
                    value={resetRole}
                    onChange={(e) => setResetRole(e.target.value as UserRole)}
                    className="w-full px-3.5 py-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-sm text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                  >
                    <option value="student">{t.portals.roleTitles.student}</option>
                    <option value="parent">{t.portals.roleTitles.parent}</option>
                    <option value="teacher">{t.portals.roleTitles.teacher}</option>
                    <option value="admin">{t.portals.roleTitles.admin}</option>
                    <option value="inspector">{t.portals.roleTitles.inspector}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text)] mb-1.5">
                    {a.identifierLabel}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={160}
                    value={resetIdentifier}
                    onChange={(e) => setResetIdentifier(e.target.value)}
                    placeholder={a.identifierPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-sm text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text)] mb-1.5">
                    {a.contactPhoneOptional}
                  </label>
                  <input
                    type="tel"
                    maxLength={30}
                    value={resetPhone}
                    onChange={(e) => setResetPhone(e.target.value)}
                    placeholder="+998 90 123 45 67"
                    className="w-full px-3.5 py-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-sm text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text)] mb-1.5">
                    {a.resetMethodLabel}
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setResetMethod('admin')}
                      className={`p-3 rounded-[12px] border text-left transition-colors ${
                        resetMethod === 'admin'
                          ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--accent)]'
                          : 'bg-[var(--surface-2)] text-[var(--text)] border-[var(--border)] hover:border-[var(--accent)]'
                      }`}
                    >
                      <p className="text-xs font-bold">{a.methodAdminTitle}</p>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          resetMethod === 'admin' ? 'opacity-90' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {a.methodAdminDesc}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setResetMethod('sms')}
                      className={`p-3 rounded-[12px] border text-left transition-colors ${
                        resetMethod === 'sms'
                          ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--accent)]'
                          : 'bg-[var(--surface-2)] text-[var(--text)] border-[var(--border)] hover:border-[var(--accent)]'
                      }`}
                    >
                      <p className="text-xs font-bold">{a.methodSmsTitle}</p>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          resetMethod === 'sms' ? 'opacity-90' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {a.methodSmsDesc}
                      </p>
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setForgotModalOpen(false)}
                    className="px-4 py-2.5 rounded-[12px] border border-[var(--border)] text-xs font-bold text-[var(--text)] hover:bg-[var(--surface-2)]"
                  >
                    {a.cancelBtn}
                  </button>
                  <button
                    type="submit"
                    disabled={resetSubmitting}
                    className="px-5 py-2.5 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-xs font-bold disabled:opacity-50"
                  >
                    {resetSubmitting ? a.submitting : a.sendRequestBtn}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Profile Auth Modal (Kirish / Ro‘yxatdan o‘tish) */}
      {profileModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setProfileModalOpen(false);
            }
          }}
          className="fixed inset-0 z-50 bg-[var(--backdrop-bg)] backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-[var(--surface)] text-[var(--text)] rounded-[24px] border border-[var(--border)] max-w-lg w-full shadow-[var(--shadow-2)] overflow-hidden max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="bg-[var(--surface-2)] text-[var(--text)] px-6 py-4 flex items-center justify-between gap-4 border-b border-[var(--border)] shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={CREST_IMAGE}
                  alt="131-IDUM"
                  className="w-9 h-9 rounded-[8px] object-contain shrink-0"
                />
                <div className="min-w-0">
                  <h3
                    id="profile-modal-title"
                    className="text-base sm:text-lg font-extrabold tracking-tight truncate"
                  >
                    {a.modalTitle}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] truncate">{a.modalSubtitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                aria-label={a.closeModalAria}
                className="w-9 h-9 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-2)] text-[var(--text)] flex items-center justify-center transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
              {/* Two Main Mode Choices */}
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-[var(--surface-2)] border border-[var(--border)] rounded-[12px]">
                <button
                  type="button"
                  onClick={() => {
                    setModalAuthMode('login');
                    setErrorMsg(null);
                  }}
                  className={`py-2.5 px-3 rounded-[10px] text-sm font-bold transition-colors whitespace-nowrap ${
                    modalAuthMode === 'login'
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {a.tabLogin}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModalAuthMode('register');
                    setErrorMsg(null);
                    if (modalRole !== 'student' && modalRole !== 'parent') {
                      setModalRole('student');
                    }
                  }}
                  className={`py-2.5 px-3 rounded-[10px] text-sm font-bold transition-colors whitespace-nowrap ${
                    modalAuthMode === 'register'
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {a.tabRegister}
                </button>
              </div>

              {/* Role Selector */}
              <div>
                <p className="text-xs font-semibold text-[var(--text-muted)] mb-2">
                  {a.selectRoleLabel}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ROLE_CARDS.map((card) => {
                    const Icon = card.icon;
                    const isSelected = modalRole === card.role;
                    return (
                      <button
                        key={card.role}
                        type="button"
                        onClick={() => {
                          setModalRole(card.role);
                          setErrorMsg(null);
                          if (card.role === 'parent') {
                            setGoogleRegRole('parent');
                          } else if (card.role === 'student') {
                            setGoogleRegRole('student');
                          }
                        }}
                        className={`flex items-center gap-2 px-3 py-2.5 rounded-[12px] border text-left text-xs font-bold transition-all ${
                          isSelected
                            ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--accent)]'
                            : 'bg-[var(--surface-2)] text-[var(--text)] border-[var(--border)] hover:border-[var(--accent)]'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{t.portals.roleTitles[card.role]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {errorMsg && (
                <div className="p-3.5 rounded-[12px] bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 text-sm flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p>{errorMsg}</p>
                    {showConsoleGuide && <p className="text-xs opacity-90">{a.consoleGuideNote}</p>}
                  </div>
                </div>
              )}

              {/* Active Form Inside Modal */}
              {modalAuthMode === 'register' && modalRole === 'parent' ? (
                <form onSubmit={handleParentRegister} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                        {a.parentFirstName}
                      </label>
                      <input
                        type="text"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Dilshod"
                        className="w-full px-3.5 py-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                        {a.lastName}
                      </label>
                      <input
                        type="text"
                        required
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Karimov"
                        className="w-full px-3.5 py-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                      {a.childClass}
                    </label>
                    {loadingClasses ? (
                      <div className="h-10 bg-[var(--surface-2)] rounded-[12px]" />
                    ) : (
                      <select
                        value={selectedClassId}
                        onChange={(e) => setSelectedClassId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      >
                        {classes.map((cls) => (
                          <option key={cls.id} value={cls.id}>
                            {cls.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                      {a.childFullName}
                    </label>
                    <input
                      type="text"
                      required
                      value={parentChildName}
                      onChange={(e) => setParentChildName(e.target.value)}
                      placeholder={a.childFullNamePlaceholder}
                      className="w-full px-3.5 py-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                      {a.phoneOptional}
                    </label>
                    <input
                      type="tel"
                      value={parentPhone}
                      onChange={(e) => setParentPhone(e.target.value)}
                      placeholder="+998 90 123 45 67"
                      className="w-full px-3.5 py-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                        {a.loginLabel}
                      </label>
                      <input
                        type="text"
                        required
                        minLength={3}
                        value={regLogin}
                        onChange={(e) => setRegLogin(e.target.value)}
                        placeholder="karimov_ota"
                        className="w-full px-3.5 py-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                        {a.password}
                      </label>
                      <div className="relative">
                        <input
                          type={showRegPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder={a.minSixChars}
                          className="w-full px-3.5 py-2.5 pr-10 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword((v) => !v)}
                          aria-label={a.showPasswordAria}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)]"
                        >
                          {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || classes.length === 0}
                    className="w-full py-3 px-5 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-sm font-bold disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <UserPlus className="w-4 h-4" />
                    {submitting ? a.submitting : a.registerAsParent}
                  </button>
                </form>
              ) : modalAuthMode === 'register' && modalRole === 'student' ? (
                <form onSubmit={handleStudentRegister} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                        {a.studentFirstName}
                      </label>
                      <input
                        type="text"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Azizbek"
                        className="w-full px-3.5 py-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                        {a.lastName}
                      </label>
                      <input
                        type="text"
                        required
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Karimov"
                        className="w-full px-3.5 py-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                      {a.studentClass}
                    </label>
                    {loadingClasses ? (
                      <div className="h-10 bg-[var(--surface-2)] rounded-[12px]" />
                    ) : (
                      <select
                        value={selectedClassId}
                        onChange={(e) => setSelectedClassId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      >
                        {classes.map((cls) => (
                          <option key={cls.id} value={cls.id}>
                            {cls.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                        {a.loginLabel}
                      </label>
                      <input
                        type="text"
                        required
                        minLength={3}
                        value={regLogin}
                        onChange={(e) => setRegLogin(e.target.value)}
                        placeholder="azizbek_9a"
                        className="w-full px-3.5 py-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                        {a.password}
                      </label>
                      <div className="relative">
                        <input
                          type={showRegPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder={a.minSixChars}
                          className="w-full px-3.5 py-2.5 pr-10 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword((v) => !v)}
                          aria-label={a.showPasswordAria}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)]"
                        >
                          {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || classes.length === 0}
                    className="w-full py-3 px-5 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-sm font-bold disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <UserPlus className="w-4 h-4" />
                    {submitting ? a.submitting : a.registerAsStudent}
                  </button>

                  <div className="flex items-start gap-2 text-xs text-[var(--text-muted)] bg-[var(--surface-2)] border border-[var(--border)] rounded-[12px] p-3">
                    <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                    <span>{a.studentApprovalHint}</span>
                  </div>
                </form>
              ) : modalAuthMode === 'register' ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-[12px] bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] border border-[color-mix(in_srgb,var(--accent)_35%,var(--border))] text-[var(--text)] text-sm space-y-2">
                    <div className="flex items-start gap-2.5">
                      <UserCheck className="w-5 h-5 text-[var(--accent)] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">
                          {a.staffOnlyRegisterTitle(t.portals.roleTitles[modalRole])}
                        </p>
                        <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                          {a.staffOnlyRegisterDesc}
                        </p>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalAuthMode('login')}
                    className="w-full py-3 px-5 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-sm font-bold transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <span>{a.switchToLoginBtn(t.portals.roleTitles[modalRole])}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <form onSubmit={handlePasswordLogin} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text)] mb-1">
                        {a.loginOrEmail}
                      </label>
                      <input
                        type="text"
                        required
                        value={loginInput}
                        onChange={(e) => setLoginInput(e.target.value)}
                        placeholder={
                          modalRole === 'inspector'
                            ? 'inspektor_login'
                            : modalRole === 'teacher'
                              ? 'ustoz_login'
                              : modalRole === 'admin'
                                ? 'admin@131idum.uz'
                                : modalRole === 'parent'
                                  ? 'ota_ona_login'
                                  : 'azizbek_karimov'
                        }
                        className="w-full px-3.5 py-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label className="block text-xs font-semibold text-[var(--text)]">
                          {a.password}
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileModalOpen(false);
                            openForgotPasswordModal(modalRole);
                          }}
                          className="text-xs font-semibold text-[var(--accent)] hover:underline"
                        >
                          {a.forgotPassword}
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={passwordInput}
                          onChange={(e) => setPasswordInput(e.target.value)}
                          placeholder={a.passwordPlaceholder}
                          className="w-full px-3.5 py-2.5 pr-11 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={a.showPasswordAria}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)]"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3 px-5 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-sm font-bold disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2"
                    >
                      <span>
                        {submitting
                          ? a.checking
                          : a.signInAsRole(t.portals.roleTitles[modalRole])}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>

                  <div className="relative py-0.5">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-[var(--border)]" />
                    </div>
                    <div className="relative flex justify-center text-xs">
                      <span className="bg-[var(--surface)] px-3 text-[var(--text-muted)] font-medium">
                        {a.orWord}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={submitting}
                    className="w-full py-2.5 px-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-xs sm:text-sm font-bold hover:border-[var(--accent)] disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
                    {a.googleSignIn}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
