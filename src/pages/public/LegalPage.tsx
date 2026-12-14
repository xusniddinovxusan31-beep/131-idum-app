import React, { useEffect } from 'react';
import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';
import { HOMEPAGE_COPY, LanguageCode } from '../../data/homepageContent';

interface LegalPageProps {
  pageType: 'privacy' | 'terms';
  lang: LanguageCode;
  onBackHome: () => void;
}

export const LegalPage: React.FC<LegalPageProps> = ({ pageType, lang, onBackHome }) => {
  const t = HOMEPAGE_COPY[lang];
  const isPrivacy = pageType === 'privacy';
  const title = isPrivacy ? t.legal.privacyTitle : t.legal.termsTitle;
  const updated = isPrivacy ? t.legal.privacyUpdated : t.legal.termsUpdated;
  const intro = isPrivacy ? t.legal.privacyIntro : t.legal.termsIntro;
  const sections = isPrivacy ? t.legal.privacySections : t.legal.termsSections;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pageType]);

  return (
    <section className="max-w-4xl mx-auto px-5 sm:px-8 pt-28 pb-20 sm:pt-32 sm:pb-24 text-[var(--text)]">
      <button
        type="button"
        onClick={onBackHome}
        className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] text-sm font-semibold hover:border-[var(--accent)] transition-colors mb-8"
      >
        <ArrowLeft className="w-4 h-4 text-[var(--accent)]" />
        <span>{t.legal.backHomeBtn}</span>
      </button>

      <article className="ui-card rounded-[20px] p-6 sm:p-10 space-y-6">
        <div className="flex items-start gap-4 pb-6 border-b border-[var(--border)]">
          <div className="w-12 h-12 rounded-[12px] bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] border border-[color-mix(in_srgb,var(--accent)_35%,transparent)] text-[var(--accent)] flex items-center justify-center shrink-0">
            {isPrivacy ? <ShieldCheck className="w-6 h-6" /> : <FileText className="w-6 h-6" />}
          </div>
          <div>
            <p className="text-xs font-mono-num text-[var(--text-muted)]">{updated}</p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.02em] text-[var(--text)] mt-1">
              {title}
            </h1>
          </div>
        </div>

        <p className="text-sm sm:text-base text-[var(--text)] leading-relaxed max-w-[68ch]">
          {intro}
        </p>

        <div className="space-y-6 pt-2">
          {sections.map((section) => (
            <div key={section.heading} className="space-y-2 max-w-[68ch]">
              <h2 className="font-display text-lg font-bold text-[var(--text)]">
                {section.heading}
              </h2>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">{section.body}</p>
            </div>
          ))}
        </div>
      </article>
    </section>
  );
};
