import React, { useEffect, useState } from 'react';
import { Award, ExternalLink, Eye, PlayCircle, X } from 'lucide-react';
import { HOMEPAGE_COPY, LanguageCode } from '../data/homepageContent';
import { formatLocalizedNewsDate, TELEGRAM_CHANNEL_HANDLE } from '../services/schoolService';
import { TelegramPostItem } from '../types/school';

interface TelegramPostModalProps {
  post: TelegramPostItem | null;
  lang: LanguageCode;
  onClose: () => void;
}

export function extractHeadlineAndBody(rawText: string): { headline: string; body: string } {
  const cleaned = rawText.replace(/\r/g, '').trim();
  if (!cleaned) {
    return { headline: TELEGRAM_CHANNEL_HANDLE, body: '' };
  }
  const lines = cleaned
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 1) {
    const firstSentenceMatch = lines[0].match(/^(.{18,120}?[.!?])(?:\s+(.*))?$/);
    if (firstSentenceMatch) {
      return {
        headline: firstSentenceMatch[1].trim(),
        body: (firstSentenceMatch[2] || lines[0]).trim(),
      };
    }
    return {
      headline: lines[0].length > 92 ? `${lines[0].slice(0, 89).trim()}...` : lines[0],
      body: lines[0],
    };
  }
  const headline = lines[0].length > 120 ? `${lines[0].slice(0, 117).trim()}...` : lines[0];
  const body = lines.slice(1).join('\n\n').trim() || lines[0];
  return { headline, body };
}

export const TelegramPostModal: React.FC<TelegramPostModalProps> = ({ post, lang, onClose }) => {
  const t = HOMEPAGE_COPY[lang];
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  useEffect(() => {
    setActiveImageIdx(0);
  }, [post?.id]);

  useEffect(() => {
    if (!post) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [post, onClose]);

  if (!post) return null;

  const { headline, body } = extractHeadlineAndBody(post.text);
  const formattedDate = formatLocalizedNewsDate(post.datetime, lang);
  const isAchievement = Boolean(post.isAchievement || post.manualAchievement);
  const images = post.images.length > 0 ? post.images : ['/images/campus-640.webp'];
  const currentImage = images[Math.min(activeImageIdx, images.length - 1)];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tg-post-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 bg-[var(--backdrop-bg)] backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-[var(--surface)] text-[var(--text)] rounded-[24px] border border-[var(--border)] max-w-2xl w-full shadow-[var(--shadow-2)] overflow-hidden max-h-[90vh] flex flex-col">
        <div className="relative aspect-[16/9] bg-[var(--surface-2)] shrink-0 overflow-hidden">
          <img
            src={currentImage}
            alt={headline}
            referrerPolicy="no-referrer"
            onError={(e) => {
              if (!e.currentTarget.src.endsWith('/images/campus-640.webp')) {
                e.currentTarget.src = '/images/campus-640.webp';
              }
            }}
            className="w-full h-full object-cover"
          />

          <button
            type="button"
            onClick={onClose}
            aria-label={t.news.closeBtn}
            className="absolute top-3.5 right-3.5 min-w-[44px] min-h-[44px] rounded-full bg-black/70 hover:bg-black/85 text-white flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          {images.length > 1 && (
            <div className="absolute bottom-3 left-4 flex items-center gap-2">
              {images.map((_, idx) => (
                <button
                  key={`${post.id}-thumb-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`px-2.5 py-1 rounded-[8px] text-xs font-mono-num font-semibold transition-colors ${
                    idx === activeImageIdx
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                      : 'bg-black/70 text-white hover:bg-black/85'
                  }`}
                >
                  {idx + 1}/{images.length}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 sm:p-8 overflow-y-auto space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
            <span className="font-semibold text-[var(--accent)]">{TELEGRAM_CHANNEL_HANDLE}</span>
            {formattedDate && (
              <>
                <span aria-hidden="true">·</span>
                <time dateTime={post.datetime} className="font-mono-num">
                  {formattedDate}
                </time>
              </>
            )}
            {isAchievement && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent)]">
                  <Award className="w-3.5 h-3.5" />
                  {t.prideSection.achievementLabel}
                </span>
              </>
            )}
            {post.video && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <PlayCircle className="w-3.5 h-3.5" />
                  {t.news.videoBadge}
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

          <h3
            id="tg-post-modal-title"
            className="font-display text-xl sm:text-2xl font-bold text-[var(--text)] leading-snug"
          >
            {headline}
          </h3>

          <div className="pt-3 border-t border-[var(--border)] text-sm sm:text-base text-[var(--text-muted)] leading-relaxed whitespace-pre-line max-w-[68ch]">
            {body || post.text}
          </div>

          {(post.links || []).length > 0 && (
            <div className="pt-2 flex flex-wrap gap-3">
              {(post.links || [])
                .filter((lnk) => /^https?:\/\//i.test(lnk.url))
                .slice(0, 4)
                .map((lnk, idx) => (
                  <a
                    key={`${lnk.url}-${idx}`}
                    href={lnk.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] underline underline-offset-4 hover:opacity-80"
                  >
                    <span>{lnk.text}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ))}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3 shrink-0 bg-[var(--surface-2)]">
          <a
            href={post.url}
            target="_blank"
            rel="noreferrer noopener"
            className="min-h-[44px] px-4 py-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <span>{t.news.openTelegramPost}</span>
            <ExternalLink className="w-4 h-4 text-[var(--accent)]" />
          </a>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 rounded-[12px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] text-sm font-bold transition-colors"
          >
            {t.news.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
