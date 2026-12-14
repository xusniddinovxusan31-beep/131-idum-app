import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Atom,
  Award,
  Bell,
  BookOpen,
  BrainCircuit,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ClipboardCheck,
  Clock,
  Code2,
  Compass,
  ExternalLink,
  Eye,
  FileText,
  GraduationCap,
  Languages,
  Layers,
  Library,
  LifeBuoy,
  MapPin,
  MessageSquare,
  MonitorPlay,
  Phone,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Send,
  Sigma,
  Snowflake,
  Sparkles,
  Trophy,
  UserCheck,
  XCircle,
} from 'lucide-react';
import heroSchoolInteriorImg from '../assets/images/hero_atrium_school_interior_1796622243748.jpg';
import { useWinterSeason } from '../context/WinterSeasonContext';
import { extractHeadlineAndBody, TelegramPostModal } from './TelegramPostModal';
import { HOMEPAGE_COPY, LanguageCode, LivePreviewRole, ShowcaseTabId } from '../data/homepageContent';
import {
  fetchTelegramFeed,
  formatLocalizedNewsDate,
  HomepagePublicData,
  selectAchievementPosts,
  TELEGRAM_CHANNEL_HANDLE,
  TELEGRAM_CHANNEL_URL,
} from '../services/schoolService';
import { DEFAULT_LESSON_TIMES, PublicClass, TelegramPostItem, UserRole } from '../types/school';

export interface RoleCardMeta {
  role: UserRole;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
}

interface SchoolHomeLandingProps {
  lang: LanguageCode;
  classes: PublicClass[];
  homepageData: HomepagePublicData;
  loadingHomepage: boolean;
  highlightPortals: boolean;
  activeShowcaseTab: ShowcaseTabId;
  onSelectShowcaseTab: (tab: ShowcaseTabId) => void;
  primaryRoleCards: RoleCardMeta[];
  parentRoleCard: RoleCardMeta | null;
  onNavigateSection: (sectionId: string) => void;
  onOpenLoginModal: (initialMode?: 'login' | 'register') => void;
  onOpenRolePortal: (role: UserRole) => void;
  onOpenAllNews: (preloadedPosts?: TelegramPostItem[]) => void;
}

const CAPABILITY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  schedule: CalendarDays,
  grading: ClipboardCheck,
  attendance: UserCheck,
  homework: FileText,
  tests: CheckSquare,
  classes: Layers,
  communication: MessageSquare,
  library: Library,
};

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

// Unified left-aligned section header rhythm
const SectionHeader: React.FC<{
  eyebrow: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}> = ({ eyebrow, title, subtitle, action }) => (
  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
    <div>
      <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
        <Snowflake className="hidden [html[data-new-year='on']_&]:inline-block w-3.5 h-3.5 shrink-0" />
        <span>{eyebrow}</span>
      </p>
      <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold tracking-[-0.02em] leading-[1.15] text-[var(--text)] mt-2">
        {title}
      </h2>
      {subtitle && (
        <p className="text-base leading-[1.65] text-[var(--text-muted)] mt-3 max-w-[60ch]">
          {subtitle}
        </p>
      )}
    </div>
    {action && <div className="shrink-0 self-start md:self-auto">{action}</div>}
  </div>
);

// Lightweight intersection-based reveal respecting prefers-reduced-motion
const ScrollReveal: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setVisible(true);
      return;
    }
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`reveal-in ${visible ? 'is-visible' : ''} ${className}`}>
      {children}
    </div>
  );
};

// IntersectionObserver count-up numeric display preserving 0 and 1 faithfully
const AnimatedStatNumber: React.FC<{ value: number; locale?: string }> = ({
  value,
  locale = 'uz-UZ',
}) => {
  const ref = useRef<HTMLParagraphElement | null>(null);
  const [displayValue, setDisplayValue] = useState<number>(value);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || value <= 1) {
      setDisplayValue(value);
      return;
    }
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setDisplayValue(value);
      return;
    }
    if (typeof IntersectionObserver === 'undefined' || hasAnimatedRef.current) {
      setDisplayValue(value);
      return;
    }

    let rafId = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting) || hasAnimatedRef.current) return;
        hasAnimatedRef.current = true;
        observer.disconnect();
        const duration = 650;
        const startTime = performance.now();
        const tick = (nowTime: number) => {
          const progress = Math.min(1, (nowTime - startTime) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          setDisplayValue(Math.round(eased * value));
          if (progress < 1) {
            rafId = window.requestAnimationFrame(tick);
          } else {
            setDisplayValue(value);
          }
        };
        rafId = window.requestAnimationFrame(tick);
      },
      { threshold: 0.25 }
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [value]);

  return (
    <p
      ref={ref}
      className="font-mono-num tabular-nums text-[40px] leading-none font-extrabold text-[var(--text)] tracking-tight"
    >
      {displayValue.toLocaleString(locale)}
    </p>
  );
};

export const SchoolHomeLanding: React.FC<SchoolHomeLandingProps> = ({
  lang,
  classes,
  homepageData,
  loadingHomepage,
  highlightPortals,
  activeShowcaseTab,
  onSelectShowcaseTab,
  primaryRoleCards,
  parentRoleCard,
  onNavigateSection,
  onOpenLoginModal,
  onOpenRolePortal,
  onOpenAllNews,
}) => {
  const t = HOMEPAGE_COPY[lang];
  const { newYearMode } = useWinterSeason();
  const [selectedPost, setSelectedPost] = useState<TelegramPostItem | null>(null);
  const [telegramPosts, setTelegramPosts] = useState<TelegramPostItem[]>([]);
  const [loadingTelegram, setLoadingTelegram] = useState(true);
  const [telegramError, setTelegramError] = useState(false);
  const [telegramStale, setTelegramStale] = useState(false);
  const [loadedImages, setLoadedImages] = useState<Record<string, boolean>>({});

  const [now, setNow] = useState<Date>(() => new Date());
  const [previewClassId, setPreviewClassId] = useState<string>('');
  const [questionIndex, setQuestionIndex] = useState<number>(() => {
    const dayOfYear = Math.floor(Date.now() / 86400000);
    return dayOfYear % 3;
  });
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [selectedTrackId, setSelectedTrackId] = useState<string>('it');
  const [livePreviewRole, setLivePreviewRole] = useState<LivePreviewRole>('student');
  const [demoScores, setDemoScores] = useState<Record<string, number>>({});
  const [openFaqId, setOpenFaqId] = useState<string | null>('faq-reg');

  const loadTelegramNews = React.useCallback(async () => {
    setLoadingTelegram(true);
    setTelegramError(false);
    const res = await fetchTelegramFeed({ limit: 12 });
    if (res.posts.length > 0) {
      setTelegramPosts(res.posts);
      setTelegramStale(res.stale);
      setTelegramError(false);
    } else {
      setTelegramPosts([]);
      setTelegramError(Boolean(res.error));
    }
    setLoadingTelegram(false);
  }, []);

  useEffect(() => {
    loadTelegramNews();
  }, [loadTelegramNews]);

  // Inject dynamic Schema.org NewsArticle graph from live channel posts
  useEffect(() => {
    if (typeof document === 'undefined' || telegramPosts.length === 0) return;
    const scriptId = 'dynamic-news-jsonld';
    let scriptEl = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = scriptId;
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    const articles = telegramPosts.slice(0, 6).map((post) => {
      const { headline, body } = extractHeadlineAndBody(post.text);
      const imageAbs =
        post.images[0] && post.images[0].startsWith('http')
          ? post.images[0]
          : post.images[0]
            ? `${window.location.origin}${post.images[0]}`
            : `${window.location.origin}/images/campus-1024.webp`;
      return {
        '@type': 'NewsArticle',
        headline: headline.slice(0, 110),
        datePublished: post.datetime || new Date().toISOString(),
        articleBody: body.slice(0, 300),
        image: [imageAbs],
        mainEntityOfPage: post.url,
        publisher: {
          '@type': 'EducationalOrganization',
          name: '131-IDUM',
        },
      };
    });
    scriptEl.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': articles,
    });
  }, [telegramPosts]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (classes.length > 0 && (!previewClassId || !classes.some((c) => c.id === previewClassId))) {
      const preferred = classes.find((c) => c.name.includes('10-B')) || classes[0];
      setPreviewClassId(preferred.id);
    }
  }, [classes, previewClassId]);

  useEffect(() => {
    setSelectedOption(null);
  }, [lang, questionIndex]);

  const liveBellStatus = useMemo(() => {
    const currentMin = now.getHours() * 60 + now.getMinutes();
    const periods = Object.entries(DEFAULT_LESSON_TIMES).map(([numStr, times]) => ({
      period: Number(numStr),
      start: times.start,
      end: times.end,
      startMin: parseMinutes(times.start),
      endMin: parseMinutes(times.end),
    }));

    const active = periods.find((p) => currentMin >= p.startMin && currentMin < p.endMin);
    if (active) {
      return {
        kind: 'active' as const,
        period: active.period,
        remainingMinutes: Math.max(1, active.endMin - currentMin),
        timeRange: `${active.start} – ${active.end}`,
      };
    }

    const firstStart = periods[0].startMin;
    const lastEnd = periods[periods.length - 1].endMin;
    if (currentMin >= firstStart && currentMin < lastEnd) {
      const nextPeriod = periods.find((p) => p.startMin > currentMin);
      return {
        kind: 'break' as const,
        period: nextPeriod?.period || null,
        remainingMinutes: nextPeriod ? Math.max(1, nextPeriod.startMin - currentMin) : 0,
        timeRange: nextPeriod ? `${nextPeriod.start} – ${nextPeriod.end}` : '',
      };
    }

    return {
      kind: 'off' as const,
      period: null,
      remainingMinutes: 0,
      timeRange: '08:30 – 15:45',
    };
  }, [now]);

  const formattedClock = useMemo(() => {
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }, [now]);

  const statItems: {
    key: string;
    label: string;
    value: number | null;
    fixedValue?: number;
    caption: string;
  }[] = [
    {
      key: 'students',
      label: t.stats.studentsLabel,
      value: homepageData.stats.studentsCount,
      caption: t.stats.studentsCaption,
    },
    {
      key: 'teachers',
      label: t.stats.teachersLabel,
      value: homepageData.stats.teachersCount,
      caption: t.stats.teachersCaption,
    },
    {
      key: 'classes',
      label: t.stats.classesLabel,
      value: homepageData.stats.classesCount,
      caption: t.stats.classesCaption,
    },
    {
      key: 'modules',
      label: t.stats.modulesLabel,
      value: t.capabilities.items.length,
      fixedValue: t.capabilities.items.length,
      caption: t.stats.modulesCaption,
    },
  ];

  const questionsList = t.interactive.dailyQuestionPanel.questions;
  const currentQuestion = questionsList[questionIndex % questionsList.length];
  const isAnswered = selectedOption !== null;
  const isCorrect = isAnswered && selectedOption === currentQuestion.correctIndex;

  const activeTrack =
    t.interactive.futurePanel.tracks.find((tr) => tr.id === selectedTrackId) ||
    t.interactive.futurePanel.tracks[0];

  const latestNewsPosts = useMemo(() => telegramPosts.slice(0, 6), [telegramPosts]);
  const achievementPosts = useMemo(
    () => selectAchievementPosts(telegramPosts, 3),
    [telegramPosts]
  );

  const cycleDemoScore = (rowIdx: number, colIdx: number, baseScore: number) => {
    const key = `${rowIdx}-${colIdx}`;
    setDemoScores((prev) => {
      const current = prev[key] ?? baseScore;
      const next = current === 5 ? 4 : current === 4 ? 3 : 5;
      return { ...prev, [key]: next };
    });
  };

  return (
    <div className="idum-page-surface text-[var(--text)]">
      {/* 1. Full-Bleed Theme-Adaptive Modern High-Tech School Interior Hero Section */}
      <section
        id="bosh-sahifa"
        className="relative overflow-hidden bg-[var(--bg)] text-[var(--hero-text)] pt-28 pb-16 sm:pt-32 sm:pb-20 lg:min-h-[640px] lg:flex lg:items-center border-b border-[var(--border)] transition-colors duration-200"
      >
        {/* Full-bleed crisp modern school reception atrium, wood walls, blue benches, staircase & daylight windows */}
        <img
          src={heroSchoolInteriorImg}
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          decoding="async"
          referrerPolicy="no-referrer"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center"
        />

        {/* Soft directional contrast overlay keeping the school atrium, glass classrooms & study space clear */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 idum-hero-scrim-x transition-opacity duration-200"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 idum-hero-scrim-y transition-opacity duration-200"
        />

        <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Typography, CTA, Quick Links, Quote */}
            <div className="lg:col-span-7 max-w-[600px] animate-hero-in">
              <p className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-[0.14em] text-[var(--hero-kicker)] mb-3.5">
                {newYearMode && <Snowflake className="w-3.5 h-3.5 shrink-0" />}
                <span>{t.hero.kicker}</span>
              </p>

              <h1 className="font-display text-[clamp(2.15rem,4.1vw,3.5rem)] font-extrabold leading-[1.09] tracking-[-0.02em] text-[var(--hero-text)] text-balance">
                {t.hero.titleLead}
                <span className="text-[var(--hero-highlight)]">{t.hero.titleAccent}</span>
                {t.hero.titleTail}
              </h1>

              <p className="text-[16px] sm:text-[17px] leading-[1.65] text-[var(--hero-subtext)] max-w-[56ch] mt-4">
                {t.hero.subtitle}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3 animate-hero-delay-1">
                <button
                  type="button"
                  onClick={() => onOpenLoginModal('login')}
                  className="h-12 px-5 rounded-[12px] bg-[#F5B916] hover:bg-[#FFD24C] text-[#07152F] text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 shadow-[0_10px_26px_rgba(245,185,22,0.28)]"
                >
                  <span>{t.hero.primaryCta}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigateSection('imkoniyatlar')}
                  className="h-12 px-5 rounded-[12px] border border-[var(--hero-chip-border)] bg-[var(--hero-chip-bg)] hover:bg-[var(--hero-chip-hover)] text-[var(--hero-text)] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 backdrop-blur-xs"
                >
                  <span>{t.hero.secondaryCta}</span>
                </button>
              </div>

              {/* Quick Navigation Links */}
              <div className="mt-5 grid grid-cols-2 sm:flex sm:flex-nowrap items-center gap-2 animate-hero-delay-1">
                <button
                  type="button"
                  onClick={() => onSelectShowcaseTab('live-system')}
                  className="h-9 px-3 rounded-[12px] border border-[var(--hero-chip-border)] bg-[var(--hero-chip-bg)] hover:bg-[var(--hero-chip-hover)] hover:border-[var(--accent)] text-[13px] font-medium text-[var(--hero-text)] inline-flex items-center justify-center sm:justify-start gap-2 transition-colors whitespace-nowrap backdrop-blur-xs"
                >
                  <MonitorPlay className="w-4 h-4 text-[var(--hero-chip-icon)] shrink-0" />
                  <span className="truncate">{t.interactive.tabs[0]?.label}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectShowcaseTab('today')}
                  className="h-9 px-3 rounded-[12px] border border-[var(--hero-chip-border)] bg-[var(--hero-chip-bg)] hover:bg-[var(--hero-chip-hover)] hover:border-[var(--accent)] text-[13px] font-medium text-[var(--hero-text)] inline-flex items-center justify-center sm:justify-start gap-2 transition-colors whitespace-nowrap backdrop-blur-xs"
                >
                  <CalendarDays className="w-4 h-4 text-[var(--hero-chip-icon)] shrink-0" />
                  <span className="truncate">{t.hero.quickToday}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectShowcaseTab('daily-question')}
                  className="h-9 px-3 rounded-[12px] border border-[var(--hero-chip-border)] bg-[var(--hero-chip-bg)] hover:bg-[var(--hero-chip-hover)] hover:border-[var(--accent)] text-[13px] font-medium text-[var(--hero-text)] inline-flex items-center justify-center sm:justify-start gap-2 transition-colors whitespace-nowrap backdrop-blur-xs"
                >
                  <BrainCircuit className="w-4 h-4 text-[var(--hero-chip-icon)] shrink-0" />
                  <span className="truncate">{t.hero.quickQuestion}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectShowcaseTab('mentoring')}
                  className="h-9 px-3 rounded-[12px] border border-[var(--hero-chip-border)] bg-[var(--hero-chip-bg)] hover:bg-[var(--hero-chip-hover)] hover:border-[var(--accent)] text-[13px] font-medium text-[var(--hero-text)] inline-flex items-center justify-center sm:justify-start gap-2 transition-colors whitespace-nowrap backdrop-blur-xs"
                >
                  <LifeBuoy className="w-4 h-4 text-[var(--hero-chip-icon)] shrink-0" />
                  <span className="truncate">{t.hero.quickHelp}</span>
                </button>
              </div>

              {/* Clean editorial motto blockquote */}
              <blockquote className="mt-7 border-l-[3px] border-[var(--accent)] pl-4">
                <p className="text-[17px] sm:text-[18px] font-medium not-italic leading-snug text-[var(--hero-text)]">
                  {t.hero.motto}
                </p>
                <footer className="text-[13px] text-[var(--hero-author)] mt-1">
                  {t.hero.mottoAuthor}
                </footer>
              </blockquote>
            </div>

            {/* Right Column: Clean Rounded Real 131-IDUM School Photo with Gradual Bottom Gradient */}
            <div className="lg:col-span-5 animate-hero-delay-2 flex items-center">
              <div className="group relative w-full aspect-[4/3] sm:aspect-[16/11] lg:aspect-[5/4] rounded-[22px] overflow-hidden border border-white/18 bg-[#07152F] shadow-[0_18px_42px_rgba(7,21,47,0.22)] flex flex-col justify-end">
                <img
                  src="/images/campus-640.webp"
                  srcSet="/images/campus-640.webp 640w, /images/campus-1024.webp 1024w"
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  alt="131-IDUM maktabi binosi"
                  fetchPriority="high"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover object-[50%_38%] transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                />

                {/* Smooth gradually darkening gradient overlay on bottom portion of the photo */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 idum-photo-card-scrim"
                />

                <div className="relative z-10 px-6 pb-6 pt-14 sm:px-7 sm:pb-7">
                  <div
                    aria-hidden="true"
                    className="w-8 h-[3px] rounded-full bg-[#F5B916] mb-2.5"
                  />
                  <h2 className="font-display text-lg sm:text-[21px] font-bold text-white leading-snug tracking-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">
                    {t.hero.schoolPhotoTitle}
                  </h2>
                  <p className="text-xs sm:text-[13.5px] font-medium text-slate-100/90 mt-1.5 leading-relaxed line-clamp-2 max-w-[44ch]">
                    {t.hero.schoolPhotoDesc}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Live Firestore Metrics Strip */}
      <section className="bg-[var(--bg-elev)] border-b border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-14 sm:py-16">
          <ScrollReveal>
            <SectionHeader
              eyebrow={t.stats.kicker}
              title={t.stats.title}
              subtitle={t.stats.subtitle}
            />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {statItems.map((stat) => {
                const displayValue = stat.fixedValue !== undefined ? stat.fixedValue : stat.value;
                const isAvailable = displayValue !== null;
                return (
                  <div
                    key={stat.key}
                    className="ui-card ui-card-interactive rounded-[16px] p-6 flex flex-col justify-between"
                  >
                    <p className="text-[13px] font-medium text-[var(--text-muted)]">{stat.label}</p>
                    <div className="mt-4">
                      {loadingHomepage && stat.fixedValue === undefined ? (
                        <div className="h-10 w-24 rounded-[12px] bg-[var(--surface-2)] animate-pulse" />
                      ) : isAvailable ? (
                        <AnimatedStatNumber value={displayValue} />
                      ) : (
                        <p className="font-mono-num text-[40px] leading-none font-extrabold text-[var(--text-muted)]">
                          —
                        </p>
                      )}
                      <p className="text-[13px] text-[var(--text-muted)] mt-2.5">
                        {!loadingHomepage && !isAvailable ? t.stats.pendingData : stat.caption}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 3. Research-Backed "Nega aynan 131-IDUM?" Problem -> Solution */}
      <section
        id="nega-kerak"
        className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-16 md:py-24 scroll-mt-24"
      >
        <ScrollReveal>
          <SectionHeader
            eyebrow={t.why.kicker}
            title={t.why.title}
            subtitle={t.why.subtitle}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {t.why.cards.map((card, idx) => (
              <div
                key={`${card.metric}-${idx}`}
                className="ui-card ui-card-interactive rounded-[16px] p-6 flex flex-col justify-between"
              >
                <div>
                  <p className="font-mono-num tabular-nums text-3xl sm:text-4xl font-extrabold text-[var(--text)] tracking-tight">
                    {card.metric}
                  </p>
                  <p className="text-sm text-[var(--text-muted)] mt-3 leading-relaxed max-w-[60ch]">
                    {card.problem}
                  </p>
                </div>

                <div className="mt-6 space-y-3">
                  <button
                    type="button"
                    onClick={() => onSelectShowcaseTab(card.targetTab)}
                    className="w-full text-left rounded-[12px] border border-[color-mix(in_srgb,var(--accent)_28%,var(--border))] bg-[color-mix(in_srgb,var(--accent)_8%,transparent)] hover:bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] p-4 transition-colors min-h-[44px]"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                      {card.solutionLabel}
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-[var(--text)] mt-1 leading-snug">
                      {card.solutionText}
                    </p>
                  </button>
                  <p className="text-xs text-[var(--text-muted)]">{card.source}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 ui-card rounded-[16px] p-6 sm:p-8">
            <div className="flex items-start gap-3.5">
              <Sparkles className="w-5 h-5 text-[var(--accent)] shrink-0 mt-0.5" />
              <div className="max-w-[68ch]">
                <p className="text-sm font-semibold text-[var(--text)] leading-relaxed">
                  {t.why.pisaHighlight}
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-1.5">{t.why.pisaNote}</p>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-[var(--border)]">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent)] mb-4">
                {t.why.advantageTitle}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {t.why.advantages.map((adv) => (
                  <div
                    key={adv.title}
                    className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] p-5"
                  >
                    <p className="text-sm font-bold text-[var(--text)] leading-snug">{adv.title}</p>
                    <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
                      {adv.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 4. Interactive Live Sandbox */}
      <section
        id="bugun"
        className="bg-[var(--bg-elev)] border-y border-[var(--border)] scroll-mt-24"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-16 md:py-24">
          <ScrollReveal>
            <SectionHeader
              eyebrow={t.interactive.kicker}
              title={t.interactive.title}
              subtitle={t.interactive.subtitle}
              action={
                <div className="flex flex-wrap gap-1.5 p-1.5 rounded-[12px] bg-[var(--surface)] border border-[var(--border)]">
                  {t.interactive.tabs.map((tab) => {
                    const isActive = activeShowcaseTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => onSelectShowcaseTab(tab.id)}
                        className={`min-h-[40px] px-3.5 py-2 rounded-[10px] text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                          isActive
                            ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              }
            />

            <div className="ui-card rounded-[16px] p-6 sm:p-8">
              {activeShowcaseTab === 'live-system' && (
                <div className="space-y-6">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent)]">
                        {t.interactive.livePreviewPanel.sampleTag}
                      </p>
                      <h3 className="font-display text-xl font-bold text-[var(--text)] mt-1">
                        {t.interactive.livePreviewPanel.heading}
                      </h3>
                      <p className="text-sm text-[var(--text-muted)] mt-1 max-w-[60ch]">
                        {t.interactive.livePreviewPanel.desc}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5 p-1.5 rounded-[12px] bg-[var(--surface-2)] border border-[var(--border)] shrink-0 self-start">
                      {t.interactive.livePreviewPanel.roleTabs.map((rTab) => {
                        const isPicked = livePreviewRole === rTab.id;
                        return (
                          <button
                            key={rTab.id}
                            type="button"
                            onClick={() => setLivePreviewRole(rTab.id)}
                            className={`min-h-[40px] px-3.5 py-2 rounded-[10px] text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                              isPicked
                                ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                            }`}
                          >
                            {rTab.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {livePreviewRole === 'student' && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                      <div className="lg:col-span-7 rounded-[16px] border border-[var(--border)] bg-[var(--surface-2)] p-6 space-y-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-display text-base font-bold text-[var(--text)]">
                            {t.interactive.livePreviewPanel.student.timetableTitle}
                          </p>
                          <span className="text-xs font-semibold text-[var(--text-muted)]">
                            {t.interactive.livePreviewPanel.student.title}
                          </span>
                        </div>
                        <div className="space-y-2.5">
                          {t.interactive.livePreviewPanel.student.lessons.map((lesson) => (
                            <div
                              key={lesson.period}
                              className="flex items-center justify-between gap-3 rounded-[12px] bg-[var(--surface)] border border-[var(--border)] px-4 py-3"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-mono-num text-[var(--text-muted)]">
                                  {lesson.period}
                                </p>
                                <p className="text-sm font-bold text-[var(--text)] truncate">
                                  {lesson.subject}
                                </p>
                              </div>
                              <span className="text-xs font-semibold text-[var(--accent)] shrink-0">
                                {lesson.room}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="lg:col-span-5 rounded-[16px] border border-[var(--border)] bg-[var(--surface-2)] p-6 flex flex-col justify-between gap-4">
                        <div className="space-y-4">
                          <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] pb-3.5">
                            <span className="text-xs font-semibold text-[var(--text-muted)]">
                              {t.interactive.livePreviewPanel.student.coinLabel}
                            </span>
                            <span className="font-mono-num text-2xl font-extrabold text-[var(--accent)]">
                              {t.interactive.livePreviewPanel.student.coinValue}
                            </span>
                          </div>
                          <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2.5">
                              {t.interactive.livePreviewPanel.student.gradesTitle}
                            </p>
                            <div className="grid grid-cols-3 gap-2">
                              {t.interactive.livePreviewPanel.student.grades.map((g) => (
                                <div
                                  key={g.subject}
                                  className="rounded-[12px] bg-[var(--surface)] border border-[var(--border)] p-3 text-center"
                                >
                                  <p className="font-mono-num text-xl font-extrabold text-[var(--accent)]">
                                    {g.score}
                                  </p>
                                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">
                                    {g.subject}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenRolePortal('student')}
                          className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
                        >
                          <span>{t.interactive.livePreviewPanel.student.cta}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {livePreviewRole === 'teacher' && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                      <div className="lg:col-span-8 rounded-[16px] border border-[var(--border)] bg-[var(--surface-2)] p-6 space-y-3.5 overflow-x-auto">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-display text-base font-bold text-[var(--text)]">
                            {t.interactive.livePreviewPanel.teacher.title}
                          </p>
                          <span className="text-xs font-semibold text-[var(--accent)]">
                            {t.interactive.livePreviewPanel.teacher.classLabel}
                          </span>
                        </div>

                        <table className="w-full text-left border-collapse min-w-[360px]">
                          <thead>
                            <tr className="border-b border-[var(--border)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                              <th className="py-2 pr-3 font-semibold">#</th>
                              {t.interactive.livePreviewPanel.teacher.dates.map((d) => (
                                <th key={d} className="py-2 px-2 text-center font-mono-num">
                                  {d}
                                </th>
                              ))}
                              <th className="py-2 pl-2 text-right font-semibold">Ø</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--border)] text-xs sm:text-sm">
                            {t.interactive.livePreviewPanel.teacher.rows.map((row, rIdx) => {
                              const rowScores = row.scores.map(
                                (base, cIdx) => demoScores[`${rIdx}-${cIdx}`] ?? base
                              );
                              const avg = (
                                rowScores.reduce((acc, n) => acc + n, 0) / rowScores.length
                              ).toFixed(1);
                              return (
                                <tr key={row.label}>
                                  <td className="py-2.5 pr-3 font-semibold text-[var(--text)] whitespace-nowrap">
                                    {row.label}
                                  </td>
                                  {rowScores.map((score, cIdx) => (
                                    <td key={cIdx} className="py-2 px-2 text-center">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          cycleDemoScore(rIdx, cIdx, row.scores[cIdx])
                                        }
                                        className={`w-10 h-9 rounded-[10px] font-mono-num font-bold text-xs transition-colors border ${
                                          score === 5
                                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                                            : score === 4
                                              ? 'bg-[color-mix(in_srgb,var(--accent)_16%,transparent)] border-[color-mix(in_srgb,var(--accent)_45%,transparent)] text-[var(--accent)]'
                                              : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)]'
                                        }`}
                                      >
                                        {score}
                                      </button>
                                    </td>
                                  ))}
                                  <td className="py-2.5 pl-2 text-right font-mono-num font-extrabold text-[var(--accent)]">
                                    {avg}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      <div className="lg:col-span-4 rounded-[16px] border border-[var(--border)] bg-[var(--surface-2)] p-6 flex flex-col justify-between gap-4">
                        <div className="space-y-3">
                          <p className="text-xs font-semibold text-[var(--text)] leading-relaxed">
                            {t.interactive.livePreviewPanel.teacher.matrixHint}
                          </p>
                          <p className="text-xs text-[var(--text-muted)] leading-relaxed border-t border-[var(--border)] pt-3">
                            {t.interactive.livePreviewPanel.teacher.toolsNote}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenRolePortal('teacher')}
                          className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
                        >
                          <span>{t.interactive.livePreviewPanel.teacher.cta}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {livePreviewRole === 'parent' && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                      <div className="lg:col-span-7 rounded-[16px] border border-[var(--border)] bg-[var(--surface-2)] p-6 space-y-4">
                        <p className="font-display text-base font-bold text-[var(--text)]">
                          {t.interactive.livePreviewPanel.parent.title}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="rounded-[12px] bg-[var(--surface)] border border-[var(--border)] p-4">
                            <p className="text-xs text-[var(--text-muted)]">
                              {t.interactive.livePreviewPanel.parent.attendanceTitle}
                            </p>
                            <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400 mt-1.5">
                              {t.interactive.livePreviewPanel.parent.attendanceStatus}
                            </p>
                          </div>
                          <div className="rounded-[12px] bg-[var(--surface)] border border-[var(--border)] p-4">
                            <p className="text-xs text-[var(--text-muted)]">
                              {t.interactive.livePreviewPanel.parent.gpaLabel}
                            </p>
                            <p className="font-mono-num text-xl font-extrabold text-[var(--accent)] mt-1">
                              {t.interactive.livePreviewPanel.parent.gpaValue}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="lg:col-span-5 rounded-[16px] border border-[var(--border)] bg-[var(--surface-2)] p-6 flex flex-col justify-between gap-4">
                        <div className="space-y-2">
                          <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                            {t.interactive.livePreviewPanel.parent.noticeTitle}
                          </p>
                          <p className="text-xs sm:text-sm text-[var(--text)] leading-relaxed">
                            {t.interactive.livePreviewPanel.parent.noticeText}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenRolePortal('parent')}
                          className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
                        >
                          <span>{t.interactive.livePreviewPanel.parent.cta}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeShowcaseTab === 'today' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-5 space-y-5">
                    <div>
                      <h3 className="font-display text-xl font-bold text-[var(--text)]">
                        {t.interactive.todayPanel.heading}
                      </h3>
                      <div className="mt-4 rounded-[16px] bg-[var(--surface-2)] p-5 border border-[var(--border)]">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                            {t.interactive.todayPanel.liveStatusPrefix}
                          </span>
                          <span className="font-mono-num text-lg font-extrabold text-[var(--accent)]">
                            {formattedClock}
                          </span>
                        </div>

                        <div className="mt-3 flex items-start gap-3">
                          <Bell className="w-5 h-5 text-[var(--accent)] shrink-0 mt-0.5" />
                          {liveBellStatus.kind === 'active' ? (
                            <div>
                              <p className="text-base font-bold text-[var(--text)]">
                                {liveBellStatus.period}-{t.interactive.todayPanel.lessonWord} ·{' '}
                                {t.interactive.todayPanel.activeLessonLabel}
                              </p>
                              <p className="text-xs text-[var(--text-muted)] mt-1 font-mono-num">
                                {liveBellStatus.timeRange} · {liveBellStatus.remainingMinutes}{' '}
                                {t.interactive.todayPanel.minutesLeft}
                              </p>
                            </div>
                          ) : liveBellStatus.kind === 'break' ? (
                            <div>
                              <p className="text-sm font-bold text-[var(--text)]">
                                {t.interactive.todayPanel.breakLabel}
                              </p>
                              {liveBellStatus.period && (
                                <p className="text-xs text-[var(--text-muted)] mt-1 font-mono-num">
                                  {liveBellStatus.period}-{t.interactive.todayPanel.lessonWord} (
                                  {liveBellStatus.timeRange}) · {liveBellStatus.remainingMinutes}{' '}
                                  {t.interactive.todayPanel.minutesLeft}
                                </p>
                              )}
                            </div>
                          ) : (
                            <p className="text-sm font-medium text-[var(--text-muted)]">
                              {t.interactive.todayPanel.offHoursLabel}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {classes.length > 0 && (
                      <div>
                        <label
                          htmlFor="landing-class-select"
                          className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5"
                        >
                          {t.interactive.todayPanel.classSelectLabel}
                        </label>
                        <select
                          id="landing-class-select"
                          value={previewClassId}
                          onChange={(e) => setPreviewClassId(e.target.value)}
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] text-sm font-semibold text-[var(--text)]"
                        >
                          {classes.map((cls) => (
                            <option key={cls.id} value={cls.id}>
                              {cls.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenLoginModal('login')}
                      className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-sm font-bold transition-colors whitespace-nowrap"
                    >
                      <span>{t.interactive.todayPanel.openCabinetCta}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="lg:col-span-7">
                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-3">
                      {t.interactive.todayPanel.bellScheduleTitle}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {Object.entries(DEFAULT_LESSON_TIMES).map(([periodStr, times]) => {
                        const periodNum = Number(periodStr);
                        const isCurrent =
                          liveBellStatus.kind === 'active' && liveBellStatus.period === periodNum;
                        return (
                          <div
                            key={periodNum}
                            className={`flex items-center justify-between gap-3 px-4 py-3 rounded-[12px] border transition-colors ${
                              isCurrent
                                ? 'bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] border-[var(--accent)] text-[var(--text)]'
                                : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text)]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <Clock
                                className={`w-4 h-4 shrink-0 ${
                                  isCurrent ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                                }`}
                              />
                              <span className="text-xs sm:text-sm font-bold">
                                {periodNum}-{t.interactive.todayPanel.lessonWord}
                              </span>
                            </div>
                            <span className="font-mono-num text-xs sm:text-sm font-semibold text-[var(--text-muted)]">
                              {times.start} – {times.end}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {activeShowcaseTab === 'daily-question' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-5 space-y-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
                      <BrainCircuit className="w-4 h-4" />
                      <span>{currentQuestion.subject}</span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-[var(--text)]">
                      {t.interactive.dailyQuestionPanel.heading}
                    </h3>
                    <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                      {t.interactive.dailyQuestionPanel.desc}
                    </p>

                    <div className="flex flex-wrap items-center gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => setQuestionIndex((prev) => (prev + 1) % questionsList.length)}
                        className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-[12px] border border-[var(--border)] text-xs font-bold text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>
                          {questionIndex + 1} / {questionsList.length}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenLoginModal('login')}
                        className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-xs font-bold transition-colors whitespace-nowrap"
                      >
                        <span>{t.interactive.dailyQuestionPanel.claimCoinCta}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-7 space-y-4">
                    <p className="text-base sm:text-lg font-bold text-[var(--text)] leading-snug">
                      {currentQuestion.question}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {currentQuestion.options.map((opt, idx) => {
                        const letter = ['A', 'B', 'C', 'D'][idx];
                        const isPicked = selectedOption === idx;
                        const isRightOpt = idx === currentQuestion.correctIndex;
                        let optionStyle =
                          'border-[var(--border)] bg-[var(--surface-2)] hover:border-[var(--accent)] text-[var(--text)]';
                        if (isAnswered) {
                          if (isRightOpt) {
                            optionStyle =
                              'border-emerald-500 bg-emerald-500/15 text-emerald-950 dark:text-emerald-100';
                          } else if (isPicked) {
                            optionStyle =
                              'border-red-500 bg-red-500/15 text-red-950 dark:text-red-100';
                          }
                        }
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setSelectedOption(idx)}
                            className={`min-h-[44px] flex items-center gap-3 text-left px-4 py-3 rounded-[12px] border text-sm font-semibold transition-all ${optionStyle}`}
                          >
                            <span className="font-mono-num w-7 h-7 rounded-[8px] bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center text-xs font-bold shrink-0">
                              {letter}
                            </span>
                            <span className="flex-1">{opt}</span>
                            {isAnswered && isRightOpt && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            )}
                            {isAnswered && isPicked && !isRightOpt && (
                              <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {isAnswered && (
                      <div
                        className={`rounded-[12px] border p-4 text-xs sm:text-sm space-y-1.5 ${
                          isCorrect
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100'
                            : 'border-[color-mix(in_srgb,var(--accent)_45%,var(--border))] bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] text-[var(--text)]'
                        }`}
                      >
                        <p className="font-bold">
                          {isCorrect
                            ? t.interactive.dailyQuestionPanel.correctMsg
                            : t.interactive.dailyQuestionPanel.wrongMsg}
                        </p>
                        <p className="leading-relaxed opacity-90">{currentQuestion.explanation}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeShowcaseTab === 'future' && (
                <div className="space-y-6">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                      <h3 className="font-display text-xl font-bold text-[var(--text)]">
                        {t.interactive.futurePanel.heading}
                      </h3>
                      <p className="text-sm text-[var(--text-muted)] mt-1.5 max-w-[60ch]">
                        {t.interactive.futurePanel.desc}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenLoginModal('login')}
                      className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap self-start"
                    >
                      <span>{t.interactive.futurePanel.openSimulatorCta}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {t.interactive.futurePanel.tracks.map((track) => {
                      const isSelected = track.id === activeTrack.id;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => setSelectedTrackId(track.id)}
                          className={`min-h-[44px] px-4 py-2.5 rounded-[12px] border text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                            isSelected
                              ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--accent)]'
                              : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text)] hover:border-[var(--accent)]'
                          }`}
                        >
                          {track.title}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] p-5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                        {t.interactive.futurePanel.subjectsLabel}
                      </p>
                      <p className="text-sm font-bold text-[var(--text)] mt-2">
                        {activeTrack.subjects.join(' · ')}
                      </p>
                    </div>

                    <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] p-5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                        {t.interactive.futurePanel.sertifikatLabel}
                      </p>
                      <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-2 leading-relaxed">
                        {activeTrack.sertifikatHint}
                      </p>
                    </div>

                    <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] p-5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                        {t.interactive.futurePanel.careersLabel}
                      </p>
                      <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-2 leading-relaxed">
                        {activeTrack.careers}
                      </p>
                    </div>

                    <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] p-5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                        {t.interactive.futurePanel.tipLabel}
                      </p>
                      <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-2 leading-relaxed">
                        {activeTrack.weeklyHoursTip}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeShowcaseTab === 'mentoring' && (
                <div className="space-y-6">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                      <h3 className="font-display text-xl font-bold text-[var(--text)]">
                        {t.interactive.mentoringPanel.heading}
                      </h3>
                      <p className="text-sm text-[var(--text-muted)] mt-1.5 max-w-[60ch]">
                        {t.interactive.mentoringPanel.desc}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenLoginModal('login')}
                      className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap self-start"
                    >
                      <span>{t.interactive.mentoringPanel.openPortalCta}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-2)] p-6 space-y-3.5">
                      <div className="flex items-center gap-2.5 text-[var(--accent)]">
                        <GraduationCap className="w-5 h-5" />
                        <h4 className="font-display text-base font-bold text-[var(--text)]">
                          {t.interactive.mentoringPanel.studentTitle}
                        </h4>
                      </div>
                      <div className="space-y-3">
                        {t.interactive.mentoringPanel.studentItems.map((item) => (
                          <div key={item.title} className="pt-3 border-t border-[var(--border)]">
                            <p className="text-sm font-bold text-[var(--text)]">{item.title}</p>
                            <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                              {item.detail}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-2)] p-6 space-y-3.5">
                      <div className="flex items-center gap-2.5 text-[var(--accent)]">
                        <BookOpen className="w-5 h-5" />
                        <h4 className="font-display text-base font-bold text-[var(--text)]">
                          {t.interactive.mentoringPanel.teacherTitle}
                        </h4>
                      </div>
                      <div className="space-y-3">
                        {t.interactive.mentoringPanel.teacherItems.map((item) => (
                          <div key={item.title} className="pt-3 border-t border-[var(--border)]">
                            <p className="text-sm font-bold text-[var(--text)]">{item.title}</p>
                            <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                              {item.detail}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 5. Platform Capabilities & Academic Tracks */}
      <section
        id="imkoniyatlar"
        className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-16 md:py-24 scroll-mt-24"
      >
        <ScrollReveal>
          <SectionHeader
            eyebrow={t.capabilities.kicker}
            title={t.capabilities.title}
            subtitle={t.capabilities.subtitle}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {t.capabilities.items.map((item) => {
              const Icon = CAPABILITY_ICONS[item.id] || Compass;
              return (
                <div
                  key={item.id}
                  className="group ui-card ui-card-interactive rounded-[16px] p-6"
                >
                  <div className="w-11 h-11 rounded-[12px] flex items-center justify-center bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] border border-[color-mix(in_srgb,var(--accent)_28%,transparent)] text-[var(--accent)] group-hover:bg-[var(--accent)] group-hover:text-[var(--accent-contrast)] group-hover:border-[var(--accent)] transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>

                  <h3 className="font-display text-base sm:text-lg font-bold text-[var(--text)] mt-4 tracking-tight">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-16 pt-14 border-t border-[var(--border)]">
            <SectionHeader
              eyebrow={t.tracksShowcase.kicker}
              title={t.tracksShowcase.title}
              subtitle={t.tracksShowcase.subtitle}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {t.tracksShowcase.items.map((track) => {
                const TrackIcon =
                  track.id === 'math'
                    ? Sigma
                    : track.id === 'physics'
                      ? Atom
                      : track.id === 'it'
                        ? Code2
                        : Languages;
                return (
                  <div
                    key={track.id}
                    className="ui-card ui-card-interactive rounded-[16px] p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <div className="w-11 h-11 rounded-[12px] bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] border border-[color-mix(in_srgb,var(--accent)_28%,transparent)] text-[var(--accent)] flex items-center justify-center shrink-0">
                          <TrackIcon className="w-5 h-5" />
                        </div>
                        <span className="font-mono-num text-xs font-bold text-[var(--text-muted)]">
                          {track.weeklyHours}
                        </span>
                      </div>

                      <h3 className="font-display text-lg font-bold text-[var(--text)] mt-4">
                        {track.title}
                      </h3>
                      <p className="text-xs font-semibold text-[var(--accent)] mt-1">
                        {track.focusLabel}
                      </p>
                      <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-2.5 leading-relaxed">
                        {track.description}
                      </p>
                    </div>

                    <p className="mt-4 pt-3 border-t border-[var(--border)] text-xs font-medium text-[var(--text-muted)]">
                      {track.facultyNote}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 6. Role Portals Entry Section */}
      <section
        id="kabinetlar"
        className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pb-16 md:pb-24 scroll-mt-24"
      >
        <ScrollReveal>
          <div
            className={`ui-card rounded-[20px] p-6 sm:p-8 ${
              highlightPortals ? 'border-[var(--accent)] ring-2 ring-[var(--ring)]/30' : ''
            }`}
          >
            <SectionHeader
              eyebrow={t.portals.kicker}
              title={t.portals.title}
              subtitle={t.portals.subtitle}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {primaryRoleCards.map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.role}
                    type="button"
                    onClick={() => onOpenRolePortal(card.role)}
                    className="group relative text-left rounded-[16px] p-6 bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--accent)] transition-all duration-200 ease-out hover:-translate-y-0.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0 bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] border border-[color-mix(in_srgb,var(--accent)_28%,transparent)] text-[var(--accent)] group-hover:bg-[var(--accent)] group-hover:text-[var(--accent-contrast)] group-hover:border-[var(--accent)] transition-colors">
                        <Icon className="w-5 h-5" />
                      </div>
                      <ArrowRight className="w-4 h-4 mt-1 shrink-0 text-[var(--accent)] transition-transform duration-200 group-hover:translate-x-1" />
                    </div>

                    <h3 className="text-lg font-bold text-[var(--text)] mt-4 tracking-tight">
                      {t.portals.roleTitles[card.role]}
                    </h3>
                    <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 leading-snug">
                      {t.portals.roleSubtitles[card.role]}
                    </p>
                  </button>
                );
              })}
            </div>

            {parentRoleCard && (
              <button
                type="button"
                onClick={() => onOpenRolePortal(parentRoleCard.role)}
                className="group w-full mt-5 min-h-[56px] flex items-center justify-between gap-4 rounded-[16px] px-6 py-4 bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--accent)] transition-all duration-200 ease-out hover:-translate-y-0.5"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-[12px] bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] border border-[color-mix(in_srgb,var(--accent)_28%,transparent)] text-[var(--accent)] flex items-center justify-center shrink-0 group-hover:bg-[var(--accent)] group-hover:text-[var(--accent-contrast)] transition-colors">
                    <parentRoleCard.icon className="w-5 h-5" />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="block text-sm sm:text-base font-bold text-[var(--text)]">
                      {t.portals.roleTitles[parentRoleCard.role]} {t.portals.cabinetSuffix}
                    </span>
                    <span className="block text-xs sm:text-sm text-[var(--text-muted)] truncate">
                      {t.portals.roleSubtitles[parentRoleCard.role]}
                    </span>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent)] group-hover:translate-x-1 transition-all shrink-0" />
              </button>
            )}
          </div>
        </ScrollReveal>
      </section>

      {/* 7. Live Telegram Channel News & Achievements (@chilonzor131_IDUMhayoti) */}
      <section
        id="yangiliklar"
        className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pb-16 md:pb-24 scroll-mt-24"
      >
        <ScrollReveal>
          <div className="pt-14 border-t border-[var(--border)]">
            <SectionHeader
              eyebrow={`${t.news.kicker} · ${TELEGRAM_CHANNEL_HANDLE}`}
              title={t.news.title}
              action={
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={TELEGRAM_CHANNEL_URL}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] text-xs sm:text-sm font-semibold text-[var(--text)] hover:border-[var(--accent)] transition-colors whitespace-nowrap"
                  >
                    <Send className="w-4 h-4 text-[var(--accent)]" />
                    <span>{t.news.telegramHandle}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => onOpenAllNews(telegramPosts)}
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
                  >
                    <span>{t.news.viewAllBtn}</span>
                  </button>
                </div>
              }
            />

            {telegramStale && latestNewsPosts.length > 0 && (
              <p className="mb-4 text-xs text-[var(--text-muted)]">{t.news.staleNotice}</p>
            )}

            {loadingTelegram ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[0, 1, 2, 3, 4, 5].map((idx) => (
                  <div
                    key={idx}
                    className="ui-card rounded-[16px] overflow-hidden"
                  >
                    <div className="aspect-[4/3] bg-[var(--surface-2)] animate-pulse" />
                    <div className="p-6 space-y-3">
                      <div className="h-3.5 w-32 rounded bg-[var(--surface-2)] animate-pulse" />
                      <div className="h-5 w-4/5 rounded bg-[var(--surface-2)] animate-pulse" />
                      <div className="h-4 w-full rounded bg-[var(--surface-2)] animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            ) : latestNewsPosts.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {latestNewsPosts.map((post) => {
                  const { headline, body } = extractHeadlineAndBody(post.text);
                  const formattedDate = formatLocalizedNewsDate(post.datetime, lang);
                  const isAchievement = Boolean(post.isAchievement || post.manualAchievement);
                  const primaryImg = post.images[0] || '/images/campus-640.webp';
                  const isImgReady = Boolean(loadedImages[post.id]);

                  return (
                    <article
                      key={post.id}
                      className="group ui-card ui-card-interactive flex flex-col justify-between rounded-[16px] overflow-hidden"
                    >
                      <div>
                        <div className="relative aspect-[4/3] bg-[var(--surface-2)] overflow-hidden">
                          <img
                            src={primaryImg}
                            alt={headline}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onLoad={() =>
                              setLoadedImages((prev) => ({ ...prev, [post.id]: true }))
                            }
                            onError={(e) => {
                              setLoadedImages((prev) => ({ ...prev, [post.id]: true }));
                              if (!e.currentTarget.src.endsWith('/images/campus-640.webp')) {
                                e.currentTarget.src = '/images/campus-640.webp';
                              }
                            }}
                            className={`w-full h-full object-cover transition-all duration-500 group-hover:scale-[1.03] ${
                              isImgReady ? 'opacity-100' : 'opacity-85'
                            }`}
                          />
                          {post.video && (
                            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-black/75 text-white text-xs font-semibold">
                              <PlayCircle className="w-3.5 h-3.5 text-[#F5B916]" />
                              <span>{t.news.videoBadge}</span>
                            </span>
                          )}
                        </div>

                        <div className="p-6 pb-4">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                            <time dateTime={post.datetime} className="font-mono-num">
                              {formattedDate}
                            </time>
                            {isAchievement && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent)]">
                                  <Award className="w-3.5 h-3.5" />
                                  {t.prideSection.achievementLabel}
                                </span>
                              </>
                            )}
                            {post.views && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1 font-mono-num">
                                  <Eye className="w-3.5 h-3.5" />
                                  {post.views}
                                </span>
                              </>
                            )}
                          </div>

                          <h3 className="font-display text-lg font-bold text-[var(--text)] mt-2.5 leading-snug line-clamp-2">
                            {headline}
                          </h3>

                          <p className="text-sm text-[var(--text-muted)] mt-2 leading-relaxed line-clamp-3">
                            {body}
                          </p>
                        </div>
                      </div>

                      <div className="px-6 pb-6 pt-3 border-t border-[var(--border)] flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setSelectedPost(post)}
                          className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-bold text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors whitespace-nowrap"
                        >
                          <span>{t.news.readFullBtn}</span>
                          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                        </button>

                        <a
                          href={post.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="min-h-[44px] inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)] transition-colors whitespace-nowrap"
                        >
                          <span>{t.news.readMore}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="ui-card rounded-[16px] p-8 sm:p-10 text-center max-w-2xl mx-auto space-y-4">
                <h3 className="font-display text-lg font-bold text-[var(--text)]">
                  {t.news.emptyTitle}
                </h3>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                  {telegramError ? t.news.fetchErrorNotice : t.news.emptyDesc}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={loadTelegramNews}
                    className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] border border-[var(--border)] text-sm font-semibold text-[var(--text)] hover:border-[var(--accent)]"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>{t.news.retryBtn}</span>
                  </button>
                  <a
                    href={TELEGRAM_CHANNEL_URL}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-sm font-bold"
                  >
                    <Send className="w-4 h-4" />
                    <span>{t.news.telegramChannelCta}</span>
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* 7b. Achievements Showcase */}
          <div className="mt-16 pt-14 border-t border-[var(--border)]">
            <SectionHeader
              eyebrow={t.prideSection.kicker}
              title={t.prideSection.title}
              subtitle={t.prideSection.subtitle}
              action={
                <button
                  type="button"
                  onClick={() => onOpenRolePortal('student')}
                  className="min-h-[44px] whitespace-nowrap shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-xs sm:text-sm font-bold transition-colors"
                >
                  <Trophy className="w-4 h-4 shrink-0" />
                  <span>{t.prideSection.rankingCta}</span>
                </button>
              }
            />

            {loadingTelegram ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[0, 1, 2].map((idx) => (
                  <div key={idx} className="ui-card rounded-[16px] p-6 space-y-3">
                    <div className="h-4 w-28 rounded bg-[var(--surface-2)] animate-pulse" />
                    <div className="h-5 w-4/5 rounded bg-[var(--surface-2)] animate-pulse" />
                    <div className="h-12 w-full rounded bg-[var(--surface-2)] animate-pulse" />
                  </div>
                ))}
              </div>
            ) : achievementPosts.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {achievementPosts.map((post) => {
                  const { headline, body } = extractHeadlineAndBody(post.text);
                  const formattedDate = formatLocalizedNewsDate(post.datetime, lang);
                  const previewImg = post.images[0] || '/images/campus-640.webp';
                  return (
                    <article
                      key={`ach-${post.id}`}
                      className="ui-card ui-card-interactive rounded-[16px] overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <div className="aspect-[16/9] bg-[var(--surface-2)] overflow-hidden">
                          <img
                            src={previewImg}
                            alt={headline}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              if (!e.currentTarget.src.endsWith('/images/campus-640.webp')) {
                                e.currentTarget.src = '/images/campus-640.webp';
                              }
                            }}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-6 pb-4">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="inline-flex items-center gap-1.5 font-bold text-[var(--accent)]">
                              <Award className="w-4 h-4" />
                              {t.prideSection.achievementLabel}
                            </span>
                            <time
                              dateTime={post.datetime}
                              className="font-mono-num text-[var(--text-muted)]"
                            >
                              {formattedDate}
                            </time>
                          </div>
                          <h3 className="font-display text-base sm:text-lg font-bold text-[var(--text)] mt-3 leading-snug line-clamp-2">
                            {headline}
                          </h3>
                          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-2 line-clamp-3 leading-relaxed">
                            {body}
                          </p>
                        </div>
                      </div>
                      <div className="px-6 pb-5 pt-3 border-t border-[var(--border)] flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setSelectedPost(post)}
                          className="min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[var(--accent)] hover:text-[var(--accent-hover)]"
                        >
                          <span>{t.news.readFullBtn}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <a
                          href={post.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="min-h-[44px] inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)]"
                        >
                          <span>{t.news.readMore}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="ui-card rounded-[16px] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-[12px] bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] border border-[color-mix(in_srgb,var(--accent)_28%,transparent)] text-[var(--accent)] flex items-center justify-center shrink-0">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-[var(--text)]">
                      {t.prideSection.emptyTitle}
                    </h3>
                    <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 max-w-[58ch] leading-relaxed">
                      {t.prideSection.emptyDesc}
                    </p>
                  </div>
                </div>
                <a
                  href={TELEGRAM_CHANNEL_URL}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-xs font-bold shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span>{t.news.telegramChannelCta}</span>
                </a>
              </div>
            )}
          </div>

          {/* 7c. Open Events Calendar (live Firestore events) */}
          <div className="mt-16 pt-14 border-t border-[var(--border)]">
            <SectionHeader
              eyebrow={t.eventsSection.kicker}
              title={t.eventsSection.title}
              subtitle={t.eventsSection.subtitle}
            />

            {homepageData.events.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {homepageData.events.slice(0, 6).map((ev) => (
                  <div
                    key={ev.id}
                    className="ui-card ui-card-interactive rounded-[16px] p-6 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                        <span className="font-mono-num font-bold text-[var(--accent)]">
                          {ev.date} · {ev.time}
                        </span>
                        <span className="font-mono-num">
                          {t.eventsSection.seatsLabel}: {ev.registeredCount}/{ev.totalCapacity}
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-bold text-[var(--text)] mt-2.5 leading-snug">
                        {ev.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-2 line-clamp-2 leading-relaxed">
                        {ev.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] truncate">
                        <MapPin className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                        <span className="truncate">{ev.location}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenLoginModal('login')}
                        className="min-h-[44px] inline-flex items-center text-xs font-bold text-[var(--accent)] hover:text-[var(--accent-hover)] whitespace-nowrap shrink-0"
                      >
                        {t.eventsSection.registerCta}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="ui-card rounded-[16px] p-6 sm:p-7 flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-[12px] bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] border border-[color-mix(in_srgb,var(--accent)_28%,transparent)] text-[var(--accent)] flex items-center justify-center shrink-0">
                  <CalendarDays className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-[var(--text)]">
                    {t.eventsSection.emptyTitle}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 leading-relaxed">
                    {t.eventsSection.emptyDesc}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* 8. FAQ Accordion & Official Telegram Ecosystem Card */}
          <div className="mt-16 pt-14 border-t border-[var(--border)] grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-4">
              <SectionHeader
                eyebrow={t.faqSection.kicker}
                title={t.faqSection.title}
                subtitle={t.faqSection.subtitle}
              />

              <div className="space-y-3">
                {t.faqSection.items.map((faq) => {
                  const isOpen = openFaqId === faq.id;
                  return (
                    <div
                      key={faq.id}
                      className="ui-card rounded-[16px] overflow-hidden"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqId((prev) => (prev === faq.id ? null : faq.id))}
                        className="w-full min-h-[52px] px-5 py-4 flex items-center justify-between gap-4 text-left"
                      >
                        <span className="text-sm sm:text-base font-bold text-[var(--text)]">
                          {faq.question}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[var(--accent)] shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-5 pt-0 text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed border-t border-[var(--border)]">
                          <p className="pt-3 max-w-[68ch]">{faq.answer}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="ui-card rounded-[16px] p-6 sm:p-8 space-y-4">
                <div className="w-12 h-12 rounded-[12px] bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] border border-[color-mix(in_srgb,var(--accent)_28%,transparent)] text-[var(--accent)] flex items-center justify-center">
                  <Send className="w-6 h-6" />
                </div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
                  {t.telegramBanner.kicker}
                </p>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[var(--text)] tracking-tight">
                  {t.telegramBanner.title}
                </h3>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed max-w-[54ch]">
                  {t.telegramBanner.description}
                </p>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed border-t border-[var(--border)] pt-3">
                  {t.telegramBanner.note}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href={TELEGRAM_CHANNEL_URL}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-sm font-bold transition-colors whitespace-nowrap"
                  >
                    <Send className="w-4 h-4" />
                    <span>{t.telegramBanner.channelCta}</span>
                  </a>
                  <a
                    href="https://t.me/131idum_bot"
                    target="_blank"
                    rel="noreferrer noopener"
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[12px] border border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface-2)] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    <span>{t.telegramBanner.cta}</span>
                  </a>
                </div>

                <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
                  <a
                    href="tel:+998712000131"
                    className="inline-flex items-center gap-1.5 hover:text-[var(--accent)] font-mono-num"
                  >
                    <Phone className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>+998 71 200 01 31</span>
                  </a>
                  <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                    <MapPin className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>Chilonzor, 131-IDUM</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      <TelegramPostModal
        post={selectedPost}
        lang={lang}
        onClose={() => setSelectedPost(null)}
      />
    </div>
  );
};
