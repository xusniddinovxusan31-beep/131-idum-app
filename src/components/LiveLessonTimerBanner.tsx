import React, { useEffect, useMemo, useState } from 'react';
import { Clock, ArrowRight, BookOpen, Snowflake } from 'lucide-react';
import { useWinterSeason } from '../context/WinterSeasonContext';
import { ScheduleEntry, DAYS_OF_WEEK } from '../types/school';

interface LiveLessonTimerBannerProps {
  schedules: ScheduleEntry[];
  role: 'student' | 'teacher';
  onActionClick?: () => void;
  actionLabel?: string;
}

export function formatRoomLabel(room?: string | null): string {
  const raw = (room || '').trim();
  const normalized = raw.toLowerCase();
  if (
    !raw ||
    raw === '-' ||
    raw === '—' ||
    normalized === 'belgilanmagan' ||
    normalized === 'kiritilmagan' ||
    normalized === 'xona belgilanmagan'
  ) {
    return 'Xona belgilanmagan';
  }
  if (/xona/i.test(raw)) {
    return raw;
  }
  return `${raw}-xona`;
}

function parseTimeToSeconds(hhmm: string): number {
  const parts = (hhmm || '').split(':');
  if (parts.length < 2) return -1;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return -1;
  return h * 3600 + m * 60;
}

function formatRemaining(secondsLeft: number): { mins: number; mmss: string } {
  const safe = Math.max(0, Math.floor(secondsLeft));
  const mins = Math.max(1, Math.ceil(safe / 60));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return {
    mins,
    mmss: `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`,
  };
}

export const LiveLessonTimerBanner: React.FC<LiveLessonTimerBannerProps> = ({
  schedules,
  role,
  onActionClick,
  actionLabel,
}) => {
  const { newYearMode } = useWinterSeason();
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const status = useMemo(() => {
    const jsDay = now.getDay(); // 0=Sun, 1=Mon...6=Sat
    const dayLabel =
      jsDay === 0
        ? 'Yakshanba'
        : DAYS_OF_WEEK.find((d) => d.value === jsDay)?.label || 'Bugun';

    const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const clockText = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const todayLessons = schedules
      .filter((s) => s.dayOfWeek === jsDay)
      .slice()
      .sort((a, b) => a.lessonOrder - b.lessonOrder)
      .map((s) => ({
        entry: s,
        startSec: parseTimeToSeconds(s.startTime),
        endSec: parseTimeToSeconds(s.endTime),
      }))
      .filter((item) => item.startSec >= 0 && item.endSec > item.startSec);

    const findNextSchoolDayLesson = () => {
      for (let offset = 1; offset <= 6; offset += 1) {
        const nextDayVal = ((jsDay + offset) % 7) || 7;
        if (nextDayVal === 0 || nextDayVal > 6) continue;
        const dayLessons = schedules
          .filter((s) => s.dayOfWeek === nextDayVal)
          .slice()
          .sort((a, b) => a.lessonOrder - b.lessonOrder);
        if (dayLessons.length > 0) {
          const first = dayLessons[0];
          const nextDayName =
            DAYS_OF_WEEK.find((d) => d.value === nextDayVal)?.label || 'Keyingi kun';
          return `${nextDayName} ${first.lessonOrder}-dars: ${first.subject} (${first.startTime}, ${formatRoomLabel(
            first.room
          )})`;
        }
      }
      return '';
    };

    if (jsDay === 0 || todayLessons.length === 0) {
      const nextPreview = findNextSchoolDayLesson();
      return {
        mode: 'idle' as const,
        dayLabel,
        clockText,
        headline:
          jsDay === 0
            ? 'Yakshanba — dam olish va mustaqil tayyorgarlik kuni'
            : 'Bugun jadval bo‘yicha faol dars kiritilmagan',
        subline: nextPreview
          ? `Keyingi dars: ${nextPreview}`
          : 'Haftalik dars jadvalingizni ko‘rib chiqishingiz mumkin.',
        badgeText: clockText,
        progressPct: 0,
      };
    }

    const activeIdx = todayLessons.findIndex(
      (item) => nowSec >= item.startSec && nowSec < item.endSec
    );

    if (activeIdx !== -1) {
      const current = todayLessons[activeIdx];
      const next = todayLessons[activeIdx + 1];
      const remainingSec = current.endSec - nowSec;
      const totalSec = Math.max(1, current.endSec - current.startSec);
      const progressPct = Math.min(100, Math.max(0, ((nowSec - current.startSec) / totalSec) * 100));
      const { mins, mmss } = formatRemaining(remainingSec);
      const roomPart = formatRoomLabel(current.entry.room);
      const targetContext =
        role === 'teacher' && current.entry.className
          ? ` (${current.entry.className} · ${current.entry.subject})`
          : ` (${current.entry.subject})`;
      const nextText = next
        ? `Keyingi dars: ${
            role === 'teacher' && next.entry.className
              ? `${next.entry.className} · ${next.entry.subject}`
              : next.entry.subject
          } (${formatRoomLabel(next.entry.room)})`
        : 'Bu bugungi oxirgi dars';

      return {
        mode: 'active' as const,
        dayLabel,
        clockText,
        headline: `Hozir ${current.entry.lessonOrder}-dars${targetContext} · Tugashiga ${mins} daqiqa qoldi · ${nextText}`,
        subline: `${current.entry.startTime} – ${current.entry.endTime} · ${roomPart} · ${current.entry.teacherName}`,
        badgeText: mmss,
        progressPct,
      };
    }

    const upcomingIdx = todayLessons.findIndex((item) => nowSec < item.startSec);
    if (upcomingIdx !== -1) {
      const next = todayLessons[upcomingIdx];
      const remainingSec = next.startSec - nowSec;
      const { mins, mmss } = formatRemaining(remainingSec);
      const isBreak = upcomingIdx > 0;
      const prefix = isBreak ? 'Tanaffus' : 'Dars oldi';
      const nextDesc =
        role === 'teacher' && next.entry.className
          ? `${next.entry.className} · ${next.entry.subject}`
          : next.entry.subject;

      return {
        mode: 'break' as const,
        dayLabel,
        clockText,
        headline: `${prefix} · ${next.entry.lessonOrder}-dars (${nextDesc}, ${formatRoomLabel(
          next.entry.room
        )}) boshlanishiga ${mins} daqiqa qoldi`,
        subline: `Boshlanish vaqti: ${next.entry.startTime} – ${next.entry.endTime} · ${next.entry.teacherName}`,
        badgeText: mmss,
        progressPct: 0,
      };
    }

    const nextDayPreview = findNextSchoolDayLesson();
    return {
      mode: 'finished' as const,
      dayLabel,
      clockText,
      headline: `Bugungi barcha ${todayLessons.length} ta dars yakunlandi`,
      subline: nextDayPreview
        ? `Keyingi dars: ${nextDayPreview}`
        : 'Uyga vazifalar va tezkor onlayn testlarni bajarish uchun ajoyib vaqt.',
      badgeText: clockText,
      progressPct: 100,
    };
  }, [now, schedules, role]);

  return (
    <div
      className={`rounded-xl bg-[#0A1E3D] text-white border shadow-sm overflow-hidden transition-colors ${
        newYearMode
          ? 'border-[#93C5FD]/45 shadow-[0_6px_22px_rgba(147,197,253,0.12)]'
          : 'border-[#163463]'
      }`}
    >
      {newYearMode && (
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-gradient-to-r from-sky-300/60 via-[#F2BA1D]/80 to-sky-300/60"
        />
      )}
      <div className="px-4 py-3.5 sm:px-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="relative w-10 h-10 rounded-lg bg-[#F2BA1D]/15 border border-[#F2BA1D]/40 text-[#F2BA1D] flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
            {newYearMode && (
              <Snowflake
                aria-hidden="true"
                className="absolute -top-1 -right-1 w-3.5 h-3.5 text-sky-200 drop-shadow-xs"
              />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#F2BA1D]">
              <span>Jonli dars taymeri</span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-200">{status.dayLabel}</span>
            </div>
            <p className="text-sm sm:text-[15px] font-semibold text-white mt-0.5 leading-snug">
              {status.headline}
            </p>
            <p className="text-xs text-slate-300 mt-0.5 truncate">{status.subline}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 self-start lg:self-center">
          <div className="px-3 py-1.5 rounded-lg bg-[#F2BA1D] text-[#0A1E3D] font-mono-num text-sm font-extrabold tracking-tight">
            {status.badgeText}
          </div>
          {onActionClick && (
            <button
              type="button"
              onClick={onActionClick}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#F2BA1D]" />
              <span>{actionLabel || 'Jadvalni ochish'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
      {status.mode === 'active' && (
        <div className="h-1 bg-white/10 w-full">
          <div
            className="h-full bg-[#F2BA1D] transition-all duration-1000"
            style={{ width: `${status.progressPct.toFixed(1)}%` }}
          />
        </div>
      )}
    </div>
  );
};
