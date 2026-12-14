import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  ExternalLink,
  Eye,
  PlayCircle,
  RefreshCw,
  Send,
} from 'lucide-react';
import { extractHeadlineAndBody, TelegramPostModal } from '../../components/TelegramPostModal';
import { HOMEPAGE_COPY, LanguageCode } from '../../data/homepageContent';
import {
  fetchTelegramFeed,
  formatLocalizedNewsDate,
  TELEGRAM_CHANNEL_HANDLE,
  TELEGRAM_CHANNEL_URL,
} from '../../services/schoolService';
import { TelegramPostItem } from '../../types/school';

type NewsFilter = 'all' | 'news' | 'achievements';

interface AllNewsPageProps {
  lang: LanguageCode;
  initialPosts?: TelegramPostItem[];
  onBackHome: () => void;
}

export const AllNewsPage: React.FC<AllNewsPageProps> = ({
  lang,
  initialPosts = [],
  onBackHome,
}) => {
  const t = HOMEPAGE_COPY[lang];
  const [posts, setPosts] = useState<TelegramPostItem[]>(initialPosts);
  const [loading, setLoading] = useState(initialPosts.length === 0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [nextBefore, setNextBefore] = useState<string | null>(
    initialPosts.length > 0 ? initialPosts[initialPosts.length - 1].id : null
  );
  const [staleNotice, setStaleNotice] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [filter, setFilter] = useState<NewsFilter>('all');
  const [selectedPost, setSelectedPost] = useState<TelegramPostItem | null>(null);
  const [loadedImages, setLoadedImages] = useState<Record<string, boolean>>({});

  const loadInitialFeed = useCallback(async () => {
    setLoading(true);
    setHasError(false);
    const res = await fetchTelegramFeed({ limit: 12 });
    if (res.posts.length > 0) {
      setPosts(res.posts);
      setHasMore(res.hasMore);
      setNextBefore(res.nextBefore);
      setStaleNotice(res.stale);
      setHasError(false);
    } else {
      setHasError(Boolean(res.error));
      setHasMore(false);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    loadInitialFeed();
  }, [loadInitialFeed]);

  const handleLoadMore = async () => {
    if (!nextBefore || loadingMore) return;
    setLoadingMore(true);
    const res = await fetchTelegramFeed({ limit: 12, before: nextBefore });
    if (res.posts.length > 0) {
      setPosts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const added = res.posts.filter((p) => !seen.has(p.id));
        return [...prev, ...added];
      });
      setHasMore(res.hasMore);
      setNextBefore(res.nextBefore);
    } else {
      setHasMore(false);
    }
    setLoadingMore(false);
  };

  const filteredPosts = useMemo(() => {
    if (filter === 'achievements') {
      return posts.filter((p) => Boolean(p.isAchievement || p.manualAchievement));
    }
    if (filter === 'news') {
      return posts.filter((p) => !p.isAchievement && !p.manualAchievement);
    }
    return posts;
  }, [posts, filter]);

  return (
    <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pt-28 pb-20 sm:pt-32 sm:pb-24 text-[var(--text)]">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[var(--border)]">
        <div className="space-y-3 max-w-2xl">
          <button
            type="button"
            onClick={onBackHome}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] text-sm font-semibold hover:border-[var(--accent)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[var(--accent)]" />
            <span>{t.news.backHomeBtn}</span>
          </button>

          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
            {TELEGRAM_CHANNEL_HANDLE}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.02em] text-[var(--text)]">
            {t.news.allNewsTitle}
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-muted)] leading-relaxed max-w-[68ch]">
            {t.news.allNewsSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label={t.news.title}
            className="inline-flex p-1 rounded-[12px] border border-[var(--border)] bg-[var(--surface)]"
          >
            {(
              [
                { id: 'all', label: t.news.filters.all },
                { id: 'news', label: t.news.filters.news },
                { id: 'achievements', label: t.news.filters.achievements },
              ] as { id: NewsFilter; label: string }[]
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`min-h-[40px] px-4 py-2 rounded-[10px] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <a
            href={TELEGRAM_CHANNEL_URL}
            target="_blank"
            rel="noreferrer noopener"
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            <span>{t.news.telegramChannelCta}</span>
          </a>
        </div>
      </div>

      {staleNotice && posts.length > 0 && (
        <p className="mt-4 text-xs text-[var(--text-muted)]">{t.news.staleNotice}</p>
      )}

      {loading ? (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className="ui-card rounded-[16px] overflow-hidden">
              <div className="aspect-[4/3] bg-[var(--surface-2)] animate-pulse" />
              <div className="p-6 space-y-3">
                <div className="h-3.5 w-32 rounded bg-[var(--surface-2)] animate-pulse" />
                <div className="h-5 w-4/5 rounded bg-[var(--surface-2)] animate-pulse" />
                <div className="h-4 w-full rounded bg-[var(--surface-2)] animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : hasError && posts.length === 0 ? (
        <div className="mt-10 ui-card rounded-[16px] p-8 sm:p-10 max-w-2xl mx-auto text-center space-y-4">
          <p className="text-sm sm:text-base text-[var(--text)] leading-relaxed">
            {t.news.fetchErrorNotice}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={loadInitialFeed}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] border border-[var(--border)] text-[var(--text)] text-sm font-semibold hover:border-[var(--accent)]"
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
      ) : (
        <>
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPosts.map((post) => {
              const { headline, body } = extractHeadlineAndBody(post.text);
              const formattedDate = formatLocalizedNewsDate(post.datetime, lang);
              const isAchievement = Boolean(post.isAchievement || post.manualAchievement);
              const primaryImage = post.images[0] || '/images/campus-640.webp';
              const isImgReady = Boolean(loadedImages[post.id]);

              return (
                <article
                  key={post.id}
                  className="group ui-card ui-card-interactive flex flex-col justify-between rounded-[16px] overflow-hidden"
                >
                  <div>
                    <div className="relative aspect-[4/3] bg-[var(--surface-2)] overflow-hidden">
                      <img
                        src={primaryImage}
                        alt={headline}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onLoad={() => setLoadedImages((prev) => ({ ...prev, [post.id]: true }))}
                        onError={(e) => {
                          setLoadedImages((prev) => ({ ...prev, [post.id]: true }));
                          if (!e.currentTarget.src.endsWith('/images/campus-640.webp')) {
                            e.currentTarget.src = '/images/campus-640.webp';
                          }
                        }}
                        className={`w-full h-full object-cover transition-all duration-500 group-hover:scale-[1.03] ${
                          isImgReady ? 'opacity-100 blur-0' : 'opacity-60 blur-sm'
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

                      <h2 className="font-display text-lg font-bold text-[var(--text)] mt-2.5 leading-snug line-clamp-2">
                        {headline}
                      </h2>

                      <p className="text-sm text-[var(--text-muted)] mt-2 leading-relaxed line-clamp-3">
                        {body}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-3 border-t border-[var(--border)] flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedPost(post)}
                      className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-bold text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors"
                    >
                      <span>{t.news.readFullBtn}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <a
                      href={post.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="min-h-[44px] inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
                    >
                      <span>{t.news.readMore}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>

          {hasMore && nextBefore && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={handleLoadMore}
                className="min-h-[44px] px-6 py-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] text-sm font-bold inline-flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                {loadingMore ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>{t.news.loadingMore}</span>
                  </>
                ) : (
                  <span>{t.news.loadMoreBtn}</span>
                )}
              </button>
            </div>
          )}
        </>
      )}

      <TelegramPostModal post={selectedPost} lang={lang} onClose={() => setSelectedPost(null)} />
    </section>
  );
};
