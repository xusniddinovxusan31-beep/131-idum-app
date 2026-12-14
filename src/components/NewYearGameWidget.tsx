import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Gift,
  History,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Snowflake,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useWinterSeason } from '../context/WinterSeasonContext';
import {
  claimNewYearGameReward,
  fetchStudentNewYearGameRewards,
  formatFirestoreErrorUz,
} from '../services/schoolService';
import { NewYearGameReward, UserAccount } from '../types/school';

interface NewYearGameWidgetProps {
  uid: string | null;
  studentProfile?: UserAccount | null;
}

interface FloatingCoords {
  x: number;
  y: number;
}

type TargetKind = 'snowflake' | 'star' | 'gift';

interface FallingTarget {
  id: number;
  kind: TargetKind;
  xPercent: number;
  yPx: number;
  speedPx: number;
  swayPhase: number;
  swayAmp: number;
  points: number;
}

interface CatchBurst {
  id: number;
  xPercent: number;
  yPx: number;
  label: string;
  gold: boolean;
}

interface StoredGameSession {
  sessionId: string;
  startedAtMs: number;
  timeLeft: number;
  score: number;
  caughtCount: number;
  giftsCount: number;
  claimed: boolean;
}

const POS_PREFIX = '131idum_ny_game_pos:';
const BEST_PREFIX = '131idum_ny_game_best:';
const SESSION_PREFIX = '131idum_ny_active_session:';
const ROUND_SECONDS = 600; // Full 10 minutes required for +10 IDUM Coin
const BOARD_HEIGHT_PX = 340;

function scopeKey(uid: string | null): string {
  return uid && uid.trim() ? uid.trim() : 'guest';
}

function generateSessionId(uid: string | null): string {
  const cleanUid = scopeKey(uid).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 28);
  const rand = Math.random().toString(36).slice(2, 9);
  return `ny_${cleanUid}_${Date.now()}_${rand}`;
}

function formatClockMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function clampCoords(x: number, y: number, elWidth: number, elHeight: number): FloatingCoords {
  if (typeof window === 'undefined') return { x: 24, y: 520 };
  const maxX = Math.max(12, window.innerWidth - elWidth - 12);
  const maxY = Math.max(76, window.innerHeight - elHeight - 12);
  return {
    x: Math.min(maxX, Math.max(12, x)),
    y: Math.min(maxY, Math.max(76, y)),
  };
}

function readStoredCoords(uid: string | null): FloatingCoords | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${POS_PREFIX}${scopeKey(uid)}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FloatingCoords>;
    if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
      const approxW = window.innerWidth < 640 ? 48 : 154;
      return clampCoords(parsed.x, parsed.y, approxW, 48);
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function readStoredBest(uid: string | null): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(`${BEST_PREFIX}${scopeKey(uid)}`);
    const num = raw ? Number(raw) : 0;
    return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
  } catch {
    return 0;
  }
}

function readStoredSession(uid: string | null): StoredGameSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${SESSION_PREFIX}${scopeKey(uid)}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredGameSession>;
    if (
      typeof parsed.sessionId === 'string' &&
      parsed.sessionId.length >= 8 &&
      typeof parsed.startedAtMs === 'number' &&
      typeof parsed.timeLeft === 'number' &&
      typeof parsed.score === 'number' &&
      typeof parsed.caughtCount === 'number' &&
      typeof parsed.giftsCount === 'number'
    ) {
      return {
        sessionId: parsed.sessionId,
        startedAtMs: parsed.startedAtMs,
        timeLeft: Math.min(ROUND_SECONDS, Math.max(0, Math.floor(parsed.timeLeft))),
        score: Math.max(0, Math.floor(parsed.score)),
        caughtCount: Math.max(0, Math.floor(parsed.caughtCount)),
        giftsCount: Math.max(0, Math.floor(parsed.giftsCount)),
        claimed: Boolean(parsed.claimed),
      };
    }
  } catch {
    // Ignore malformed storage
  }
  return null;
}

function writeStoredSession(uid: string | null, session: StoredGameSession | null): void {
  if (typeof window === 'undefined') return;
  try {
    const key = `${SESSION_PREFIX}${scopeKey(uid)}`;
    if (!session) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

function playWinterChime(kind: TargetKind): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'gift' ? 'triangle' : 'sine';
    const baseFreq = kind === 'gift' ? 880 : kind === 'star' ? 660 : 523.25;
    osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, ctx.currentTime + 0.09);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
    osc.onended = () => {
      ctx.close().catch(() => {});
    };
  } catch {
    // Audio playback optional
  }
}

export const NewYearGameWidget: React.FC<NewYearGameWidgetProps> = ({ uid, studentProfile }) => {
  const { newYearMode, snowEnabled, toggleNewYearMode, toggleSnowEnabled } = useWinterSeason();

  const [isOpen, setIsOpen] = useState(false);
  const [modalTab, setModalTab] = useState<'game' | 'history'>('game');
  const [savedCoords, setSavedCoords] = useState<FloatingCoords | null>(() => readStoredCoords(uid));
  const [dragCoords, setDragCoords] = useState<FloatingCoords | null>(null);
  const [bestScore, setBestScore] = useState<number>(() => readStoredBest(uid));
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [phase, setPhase] = useState<'ready' | 'playing' | 'paused' | 'finished'>('ready');
  const [sessionId, setSessionId] = useState<string>(() => generateSessionId(uid));
  const [startedAtMs, setStartedAtMs] = useState<number>(() => Date.now());
  const [score, setScore] = useState(0);
  const [caughtCount, setCaughtCount] = useState(0);
  const [giftsCount, setGiftsCount] = useState(0);
  const [combo, setCombo] = useState(1);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [targets, setTargets] = useState<FallingTarget[]>([]);
  const [bursts, setBursts] = useState<CatchBurst[]>([]);

  // Firestore reward state for approved students
  const [rewardStatus, setRewardStatus] = useState<
    'idle' | 'claiming' | 'awarded' | 'already_claimed' | 'no_activity' | 'error'
  >('idle');
  const [rewardError, setRewardError] = useState<string | null>(null);
  const [rewardHistory, setRewardHistory] = useState<NewYearGameReward[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const btnRef = useRef<HTMLButtonElement | null>(null);
  const nextIdRef = useRef(1);
  const comboTimerRef = useRef<number | null>(null);
  const claimingRef = useRef(false);
  const dragSessionRef = useRef<{
    startX: number;
    startY: number;
    elStartX: number;
    elStartY: number;
    elWidth: number;
    elHeight: number;
    moved: boolean;
  } | null>(null);

  const isEligibleStudent = Boolean(
    studentProfile && studentProfile.role === 'student' && studentProfile.status === 'approved'
  );

  // Sync per-user floating position, personal best, and resumable/completed session
  useEffect(() => {
    setSavedCoords(readStoredCoords(uid));
    setBestScore(readStoredBest(uid));
    claimingRef.current = false;
    setRewardError(null);
    setTargets([]);
    setBursts([]);
    setModalTab('game');

    const saved = readStoredSession(uid);
    if (saved) {
      setSessionId(saved.sessionId);
      setStartedAtMs(saved.startedAtMs);
      setScore(saved.score);
      setCaughtCount(saved.caughtCount);
      setGiftsCount(saved.giftsCount);
      setTimeLeft(saved.timeLeft);

      if (saved.timeLeft <= 0) {
        setPhase('finished');
        setRewardStatus(
          saved.claimed
            ? 'already_claimed'
            : saved.caughtCount > 0 && saved.score > 0
              ? 'idle'
              : 'no_activity'
        );
      } else if (saved.timeLeft < ROUND_SECONDS) {
        setPhase('paused');
        setRewardStatus('idle');
      } else {
        setPhase('ready');
        setRewardStatus('idle');
      }
    } else {
      setSessionId(generateSessionId(uid));
      setStartedAtMs(Date.now());
      setScore(0);
      setCaughtCount(0);
      setGiftsCount(0);
      setTimeLeft(ROUND_SECONDS);
      setPhase('ready');
      setRewardStatus('idle');
    }
  }, [uid]);

  // Persist current session snapshot on every state checkpoint so reload never loses progress or allows double-claim
  useEffect(() => {
    if (phase === 'ready' && timeLeft === ROUND_SECONDS && score === 0) return;
    writeStoredSession(uid, {
      sessionId,
      startedAtMs,
      timeLeft,
      score,
      caughtCount,
      giftsCount,
      claimed: rewardStatus === 'awarded' || rewardStatus === 'already_claimed',
    });
  }, [uid, sessionId, startedAtMs, timeLeft, score, caughtCount, giftsCount, phase, rewardStatus]);

  // Fetch reward history when modal opens for an approved student
  const refreshRewardHistory = useCallback(async () => {
    if (!studentProfile?.uid || !isEligibleStudent) {
      setRewardHistory([]);
      return;
    }
    setHistoryLoading(true);
    try {
      const rows = await fetchStudentNewYearGameRewards(studentProfile.uid);
      setRewardHistory(rows);
    } catch (err) {
      console.warn('Could not load New Year game history:', err);
    } finally {
      setHistoryLoading(false);
    }
  }, [studentProfile?.uid, isEligibleStudent]);

  useEffect(() => {
    if (isOpen && isEligibleStudent) {
      void refreshRewardHistory();
    }
  }, [isOpen, isEligibleStudent, refreshRewardHistory]);

  // Keep dragged button within viewport on resize
  useEffect(() => {
    const handleResize = () => {
      setSavedCoords((prev) => {
        if (!prev) return null;
        const w = btnRef.current?.offsetWidth || (window.innerWidth < 640 ? 48 : 154);
        const h = btnRef.current?.offsetHeight || 48;
        return clampCoords(prev.x, prev.y, w, h);
      });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Pause active game cleanly instead of advancing idle timer if modal closes mid-round
  const handleCloseModal = useCallback(() => {
    setPhase((prev) => (prev === 'playing' ? 'paused' : prev));
    setIsOpen(false);
  }, []);

  // Close modal cleanly with Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCloseModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleCloseModal]);

  const handleLauncherPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    dragSessionRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      elStartX: rect.left,
      elStartY: rect.top,
      elWidth: rect.width,
      elHeight: rect.height,
      moved: false,
    };

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session) return;
      const dx = moveEvent.clientX - session.startX;
      const dy = moveEvent.clientY - session.startY;
      if (!session.moved && Math.hypot(dx, dy) > 6) {
        session.moved = true;
      }
      if (session.moved) {
        const clamped = clampCoords(
          session.elStartX + dx,
          session.elStartY + dy,
          session.elWidth,
          session.elHeight
        );
        setDragCoords(clamped);
      }
    };

    const handlePointerUp = (upEvent: PointerEvent) => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      const session = dragSessionRef.current;
      dragSessionRef.current = null;
      setDragCoords(null);
      if (!session) return;

      if (session.moved) {
        const dx = upEvent.clientX - session.startX;
        const dy = upEvent.clientY - session.startY;
        const nextCoords = clampCoords(
          session.elStartX + dx,
          session.elStartY + dy,
          session.elWidth,
          session.elHeight
        );
        setSavedCoords(nextCoords);
        try {
          window.localStorage.setItem(`${POS_PREFIX}${scopeKey(uid)}`, JSON.stringify(nextCoords));
        } catch {
          // Ignore storage errors
        }
      } else {
        setIsOpen(true);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  const startNewRound = useCallback(() => {
    const newSid = generateSessionId(uid);
    const now = Date.now();
    claimingRef.current = false;
    setSessionId(newSid);
    setStartedAtMs(now);
    setScore(0);
    setCaughtCount(0);
    setGiftsCount(0);
    setCombo(1);
    setTimeLeft(ROUND_SECONDS);
    setIsNewRecord(false);
    setTargets([]);
    setBursts([]);
    setRewardStatus('idle');
    setRewardError(null);
    setModalTab('game');
    setPhase('playing');
    writeStoredSession(uid, {
      sessionId: newSid,
      startedAtMs: now,
      timeLeft: ROUND_SECONDS,
      score: 0,
      caughtCount: 0,
      giftsCount: 0,
      claimed: false,
    });
  }, [uid]);

  // Countdown timer strictly during active gameplay inside open modal
  useEffect(() => {
    if (!isOpen || phase !== 'playing') return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setPhase('finished');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, phase]);

  // Claim +10 IDUM Coin once upon completing the genuine 10-minute session
  const attemptClaimReward = useCallback(async () => {
    if (!isEligibleStudent || !studentProfile) return;
    if (claimingRef.current) return;
    if (caughtCount <= 0 || score <= 0) {
      setRewardStatus('no_activity');
      return;
    }

    const completedAtMs = Date.now();
    claimingRef.current = true;
    setRewardStatus('claiming');
    setRewardError(null);

    try {
      const res = await claimNewYearGameReward({
        student: studentProfile,
        sessionId,
        score,
        caughtCount,
        giftsCount,
        durationSeconds: ROUND_SECONDS,
        startedAtMs,
        completedAtMs,
      });

      const nextStatus = res.alreadyClaimed ? 'already_claimed' : 'awarded';
      setRewardStatus(nextStatus);
      writeStoredSession(uid, {
        sessionId,
        startedAtMs,
        timeLeft: 0,
        score,
        caughtCount,
        giftsCount,
        claimed: true,
      });
      await refreshRewardHistory();
    } catch (err) {
      setRewardStatus('error');
      setRewardError(formatFirestoreErrorUz(err));
    } finally {
      claimingRef.current = false;
    }
  }, [
    isEligibleStudent,
    studentProfile,
    caughtCount,
    score,
    giftsCount,
    sessionId,
    startedAtMs,
    uid,
    refreshRewardHistory,
  ]);

  // Trigger personal best save & automatic +10 IDUM Coin claim when 10-minute timer reaches 00:00
  useEffect(() => {
    if (phase !== 'finished') return;
    if (score > bestScore) {
      setBestScore(score);
      setIsNewRecord(true);
      try {
        window.localStorage.setItem(`${BEST_PREFIX}${scopeKey(uid)}`, String(score));
      } catch {
        // Ignore storage errors
      }
    }

    if (isEligibleStudent && rewardStatus === 'idle' && !claimingRef.current) {
      void attemptClaimReward();
    }
  }, [phase, score, bestScore, uid, isEligibleStudent, rewardStatus, attemptClaimReward]);

  // Target spawning & smooth motion loop while playing
  useEffect(() => {
    if (!isOpen || phase !== 'playing') return;

    const spawnTarget = () => {
      const roll = Math.random();
      const kind: TargetKind = roll < 0.2 ? 'gift' : roll < 0.5 ? 'star' : 'snowflake';
      const points = kind === 'gift' ? 50 : kind === 'star' ? 25 : 10;
      const speedPx = kind === 'gift' ? 2.15 : kind === 'star' ? 1.85 : 1.45 + Math.random() * 0.7;
      const item: FallingTarget = {
        id: nextIdRef.current++,
        kind,
        xPercent: 10 + Math.random() * 80,
        yPx: -24,
        speedPx,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 0.25 + Math.random() * 0.35,
        points,
      };
      setTargets((prev) => (prev.length >= 11 ? prev.slice(1) : prev).concat(item));
    };

    spawnTarget();
    spawnTarget();

    const spawner = window.setInterval(spawnTarget, 560);
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTs) / 16.667, 2.2);
      lastTs = now;
      setTargets((prev) =>
        prev
          .map((item) => ({
            ...item,
            yPx: item.yPx + item.speedPx * dt,
            swayPhase: item.swayPhase + 0.04 * dt,
            xPercent: Math.min(92, Math.max(8, item.xPercent + Math.sin(item.swayPhase) * item.swayAmp)),
          }))
          .filter((item) => item.yPx < BOARD_HEIGHT_PX + 28)
      );
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);

    return () => {
      window.clearInterval(spawner);
      window.cancelAnimationFrame(rafId);
    };
  }, [isOpen, phase]);

  // Clean up combo reset timer on unmount
  useEffect(() => {
    return () => {
      if (comboTimerRef.current) window.clearTimeout(comboTimerRef.current);
    };
  }, []);

  const handleCatchTarget = (item: FallingTarget, e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (phase !== 'playing') return;

    setTargets((prev) => prev.filter((t) => t.id !== item.id));
    const earned = item.points * combo;
    setScore((prev) => prev + earned);
    setCaughtCount((prev) => prev + 1);
    if (item.kind === 'gift') {
      setGiftsCount((prev) => prev + 1);
    }

    setCombo((prev) => Math.min(3, prev + (item.kind === 'gift' ? 1 : 0)));
    if (comboTimerRef.current) window.clearTimeout(comboTimerRef.current);
    comboTimerRef.current = window.setTimeout(() => setCombo(1), 2200);

    if (soundEnabled) {
      playWinterChime(item.kind);
    }

    const burstId = nextIdRef.current++;
    setBursts((prev) =>
      prev.slice(-6).concat({
        id: burstId,
        xPercent: item.xPercent,
        yPx: Math.max(24, item.yPx),
        label: `+${earned}`,
        gold: item.kind !== 'snowflake',
      })
    );
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== burstId));
    }, 560);
  };

  const activeCoords = dragCoords || savedCoords;
  const elapsedSeconds = Math.max(0, ROUND_SECONDS - timeLeft);
  const progressPct = Math.min(100, Math.max(0, (elapsedSeconds / ROUND_SECONDS) * 100));
  const totalCoinsEarnedHistory = useMemo(
    () => rewardHistory.reduce((acc, item) => acc + (item.coinsEarned || 0), 0),
    [rewardHistory]
  );

  return (
    <>
      {/* Draggable Floating New Year Game Launcher */}
      {!isOpen && (
        <button
          ref={btnRef}
          type="button"
          onPointerDown={handleLauncherPointerDown}
          title="Yangi yil o‘yinini ochish (sudrab joyini o‘zgartirish mumkin)"
          aria-label="Yangi yil o‘yini"
          style={activeCoords ? { left: `${activeCoords.x}px`, top: `${activeCoords.y}px` } : undefined}
          className={`fixed z-30 group w-12 h-12 p-0 sm:w-auto sm:h-11 sm:px-3.5 rounded-full bg-[var(--surface)] hover:bg-[var(--surface-2)] text-[var(--text)] border border-[color-mix(in_srgb,var(--accent)_50%,var(--border))] shadow-[var(--shadow-2)] flex items-center justify-center sm:gap-2 touch-none select-none cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] ${
            activeCoords ? '' : 'right-[84px] sm:right-[180px] bottom-5'
          } ${dragCoords ? 'scale-105' : 'transition-transform duration-200 hover:scale-[1.03]'}`}
        >
          <div className="relative w-7 h-7 rounded-full bg-[#0A1E3D] text-[#F5B916] border border-[#F5B916]/45 flex items-center justify-center shrink-0">
            <Gift className="w-3.5 h-3.5" />
            {phase === 'paused' && (
              <span
                aria-hidden="true"
                className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border border-[#07152F]"
              />
            )}
          </div>
          <span className="hidden sm:inline font-display text-xs font-semibold tracking-tight whitespace-nowrap pr-0.5">
            {phase === 'paused' ? `Davom (${formatClockMMSS(timeLeft)})` : 'Yangi yil o‘yini'}
          </span>
        </button>
      )}

      {/* New Year Mini-Game Modal */}
      {isOpen && (
        <div
          onClick={handleCloseModal}
          className="fixed inset-0 z-50 bg-[var(--backdrop-bg)] backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="131-IDUM Yangi yil o‘yini"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[92dvh] rounded-[24px] bg-[var(--surface)] text-[var(--text)] border border-[#93C5FD]/35 shadow-[var(--shadow-2)] overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="bg-[#07152F] text-white px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative w-9 h-9 rounded-xl bg-[#F5B916] text-[#07152F] flex items-center justify-center shrink-0">
                  <Gift className="w-4 h-4" />
                  <Snowflake
                    aria-hidden="true"
                    className="absolute -top-1 -right-1 w-3 h-3 text-sky-200 drop-shadow"
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold leading-tight truncate flex items-center gap-1.5">
                    <span>131-IDUM Yangi yil o‘yini</span>
                    <Sparkles className="w-3.5 h-3.5 text-[#F5B916] shrink-0" />
                  </h2>
                  <p className="text-[11px] text-slate-300 truncate">
                    10 daqiqalik o‘yinni yakunlang va +10 IDUM Coin yuting
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {phase === 'playing' && (
                  <button
                    type="button"
                    onClick={() => setPhase('paused')}
                    title="Pauza"
                    aria-label="O‘yinni pauza qilish"
                    className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center transition-colors"
                  >
                    <Pause className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSoundEnabled((prev) => !prev)}
                  title={soundEnabled ? 'Ovozni o‘chirish' : 'Ovozni yoqish'}
                  aria-label={soundEnabled ? 'Ovozni o‘chirish' : 'Ovozni yoqish'}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center transition-colors"
                >
                  {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  aria-label="Yopish"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Season Controls + Tab Switcher */}
            <div className="px-4 py-2 bg-[var(--bg-elev)] border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setModalTab('game')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-semibold transition-colors ${
                    modalTab === 'game'
                      ? 'bg-[#0A1E3D] text-[#F5B916] border-[#F5B916]/45'
                      : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>O‘yin</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModalTab('history')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-semibold transition-colors ${
                    modalTab === 'history'
                      ? 'bg-[#0A1E3D] text-[#F5B916] border-[#F5B916]/45'
                      : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)]'
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Tarix{rewardHistory.length > 0 ? ` (${rewardHistory.length})` : ''}</span>
                </button>
                <button
                  type="button"
                  onClick={toggleNewYearMode}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-semibold transition-colors ${
                    newYearMode
                      ? 'bg-sky-500/15 text-[var(--text)] border-sky-400/50'
                      : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)]'
                  }`}
                >
                  <Snowflake className="w-3.5 h-3.5" />
                  <span>{newYearMode ? 'Qish: ON' : 'Qish: OFF'}</span>
                </button>
                {newYearMode && (
                  <button
                    type="button"
                    onClick={toggleSnowEnabled}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border font-semibold transition-colors ${
                      snowEnabled
                        ? 'bg-[var(--surface)] text-[var(--text)] border-[var(--accent)]'
                        : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)]'
                    }`}
                  >
                    <span>Qor: {snowEnabled ? 'ON' : 'OFF'}</span>
                  </button>
                )}
              </div>
              <span className="font-mono-num text-[11px] font-semibold text-[var(--text-muted)]">
                Rekord: <strong className="text-[var(--accent)]">{bestScore}</strong>
              </span>
            </div>

            {modalTab === 'history' ? (
              <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
                <div className="rounded-2xl bg-gradient-to-r from-[#07152F] to-[#133262] text-white p-4 border border-[#93C5FD]/35 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-sky-200">
                      Yangi yil o‘yini statistikasi
                    </p>
                    <p className="font-display text-lg font-extrabold mt-0.5">
                      {isEligibleStudent
                        ? `Jami +${totalCoinsEarnedHistory} IDUM Coin`
                        : `Eng yaxshi natija: ${bestScore} ball`}
                    </p>
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-[#F5B916] text-[#07152F] font-mono-num text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0">
                    <Coins className="w-4 h-4" />
                    <span>+10 / 10 daq</span>
                  </div>
                </div>

                {!isEligibleStudent ? (
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-elev)] p-4 text-xs text-[var(--text-muted)] leading-relaxed">
                    +10 IDUM Coin mukofoti tasdiqlangan o‘quvchilar hisobiga to‘liq 10 daqiqalik (10:00) o‘yin yakunlangandan so‘ng yoziladi. Siz mehmon yoki boshqa rol sifatida o‘yinni erkin o‘ynashingiz mumkin.
                  </div>
                ) : historyLoading ? (
                  <div className="flex items-center justify-center py-8 text-xs text-[var(--text-muted)] gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[var(--accent)]" />
                    <span>Mukofotlar tarixi yuklanmoqda...</span>
                  </div>
                ) : rewardHistory.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg-elev)] p-6 text-center space-y-2">
                    <Coins className="w-8 h-8 text-[var(--accent)] mx-auto opacity-80" />
                    <p className="text-sm font-semibold text-[var(--text)]">
                      Hali yakunlangan 10 daqiqalik o‘yin yo‘q
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      O‘yin bo‘limiga o‘tib 10:00 taymerini oxirigacha o‘ynang va birinchi +10 IDUM Coin mukofotingizni oling!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {rewardHistory.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-[var(--border)] bg-[var(--bg-elev)] px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[var(--text)] font-mono-num">
                            {item.score} ball · {item.caughtCount} ta element · {item.giftsCount} sovg‘a
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                            {new Date(item.completedAtMs).toLocaleString('uz-UZ', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-600 dark:text-emerald-300 font-mono-num text-xs font-extrabold shrink-0">
                          +{item.coinsEarned} Coin
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* Scoreboard Strip */}
                <div className="grid grid-cols-4 gap-2 px-4 py-2.5 bg-[var(--surface)] border-b border-[var(--border)] text-center shrink-0">
                  <div className="rounded-xl bg-[var(--bg-elev)] px-2 py-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                      Ball
                    </p>
                    <p className="font-mono-num text-base font-extrabold text-[var(--text)]">
                      {score}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-elev)] px-2 py-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                      Yig‘ilgan
                    </p>
                    <p className="font-mono-num text-base font-extrabold text-[var(--text)]">
                      {caughtCount}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-elev)] px-2 py-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                      Kombo
                    </p>
                    <p className="font-mono-num text-base font-extrabold text-[var(--accent)]">
                      x{combo}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-elev)] px-2 py-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                      Qolgan vaqt
                    </p>
                    <p
                      className={`font-mono-num text-base font-extrabold ${
                        timeLeft <= 30 && phase === 'playing' ? 'text-amber-500' : 'text-[var(--text)]'
                      }`}
                    >
                      {formatClockMMSS(timeLeft)}
                    </p>
                  </div>
                </div>

                {/* 10-Minute Progress Indicator */}
                <div className="px-4 py-2 bg-[var(--bg-elev)] border-b border-[var(--border)] shrink-0">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)] mb-1">
                    <span className="inline-flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>10 daqiqalik mukofot jarayoni (+10 IDUM Coin)</span>
                    </span>
                    <span className="font-mono-num text-[var(--text)]">
                      {Math.round(progressPct)}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--border)] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#93C5FD] to-[#F5B916] transition-all duration-700"
                      style={{ width: `${progressPct.toFixed(1)}%` }}
                    />
                  </div>
                </div>

                {/* Interactive Winter Night Game Board */}
                <div className="relative h-[340px] w-full overflow-hidden select-none bg-gradient-to-b from-[#07152F] via-[#0B2147] to-[#133262] shrink-0">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-slate-100/20 to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-4 left-8 text-[#F5B916]/40"
                  >
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-10 right-10 text-sky-200/30"
                  >
                    <Snowflake className="w-5 h-5" />
                  </div>

                  {/* Active Falling Targets */}
                  {phase === 'playing' &&
                    targets.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onPointerDown={(e) => handleCatchTarget(item, e)}
                        aria-label={
                          item.kind === 'gift'
                            ? 'Yangi yil sovg‘asi'
                            : item.kind === 'star'
                              ? 'Oltin yulduzcha'
                              : 'Qor parchasi'
                        }
                        style={{
                          left: `${item.xPercent}%`,
                          top: `${item.yPx}px`,
                          transform: 'translate(-50%, -50%)',
                        }}
                        className={`absolute w-12 h-12 rounded-full flex items-center justify-center touch-manipulation transition-transform active:scale-90 ${
                          item.kind === 'gift'
                            ? 'bg-[#F5B916]/20 border border-[#F5B916]/60 text-[#F5B916] shadow-[0_0_16px_rgba(245,185,22,0.35)]'
                            : item.kind === 'star'
                              ? 'bg-amber-300/15 border border-amber-200/45 text-amber-300'
                              : 'bg-sky-200/15 border border-white/30 text-white'
                        }`}
                      >
                        {item.kind === 'gift' ? (
                          <Gift className="w-6 h-6" />
                        ) : item.kind === 'star' ? (
                          <Star className="w-6 h-6 fill-current" />
                        ) : (
                          <Snowflake className="w-6 h-6" />
                        )}
                      </button>
                    ))}

                  {/* Catch Score Popups */}
                  {bursts.map((b) => (
                    <span
                      key={b.id}
                      aria-hidden="true"
                      style={{
                        left: `${b.xPercent}%`,
                        top: `${b.yPx}px`,
                        transform: 'translate(-50%, -80%)',
                      }}
                      className={`pointer-events-none absolute font-mono-num text-sm font-extrabold drop-shadow ${
                        b.gold ? 'text-[#F5B916]' : 'text-sky-200'
                      }`}
                    >
                      {b.label}
                    </span>
                  ))}

                  {/* Ready Overlay */}
                  {phase === 'ready' && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 bg-[#07152F]/70 backdrop-blur-xs">
                      <div className="w-14 h-14 rounded-2xl bg-[#F5B916] text-[#07152F] flex items-center justify-center shadow-lg mb-3.5">
                        <Snowflake className="w-7 h-7" />
                      </div>
                      <h3 className="font-display text-xl font-extrabold text-white">
                        Qor va sovg‘alarni tuting!
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-200 mt-2 max-w-[38ch] leading-relaxed">
                        10 daqiqa (10:00) davomida tushayotgan qor (+10), yulduz (+25) va sovg‘alarni (+50) yig‘ing.{' '}
                        {isEligibleStudent
                          ? 'To‘liq 10 daqiqa yakunlangach hisobingizga +10 IDUM Coin qo‘shiladi!'
                          : 'Shaxsiy rekord qo‘ying va bayram kayfiyatidan zavqlaning.'}
                      </p>
                      <button
                        type="button"
                        onClick={startNewRound}
                        className="mt-5 h-11 px-6 rounded-xl bg-[#F5B916] hover:bg-[#FFD24C] text-[#07152F] text-sm font-bold inline-flex items-center gap-2 transition-colors shadow-lg"
                      >
                        <Sparkles className="w-4 h-4" />
                        <span>10 daqiqalik o‘yinni boshlash</span>
                      </button>
                    </div>
                  )}

                  {/* Paused Overlay (preserves exact progress on close or pause) */}
                  {phase === 'paused' && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 bg-[#07152F]/78 backdrop-blur-xs">
                      <div className="w-12 h-12 rounded-2xl bg-sky-300/20 border border-sky-200/40 text-sky-200 flex items-center justify-center mb-3">
                        <Pause className="w-6 h-6" />
                      </div>
                      <h3 className="font-display text-lg font-extrabold text-white">
                        O‘yin pauzada · {formatClockMMSS(timeLeft)} qoldi
                      </h3>
                      <p className="text-xs text-slate-200 mt-1.5 max-w-[36ch]">
                        Joriy natijangiz ({score} ball) saqlanib turibdi. +10 IDUM Coin uchun davom ettiring.
                      </p>
                      <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setPhase('playing')}
                          className="h-10 px-5 rounded-xl bg-[#F5B916] hover:bg-[#FFD24C] text-[#07152F] text-sm font-bold inline-flex items-center gap-2 transition-colors"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          <span>Davom ettirish</span>
                        </button>
                        <button
                          type="button"
                          onClick={startNewRound}
                          className="h-10 px-4 rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Qaytadan boshlash</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Finished Summary Overlay */}
                  {phase === 'finished' && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5 bg-[#07152F]/86 backdrop-blur-xs">
                      <div className="w-12 h-12 rounded-2xl bg-[#F5B916] text-[#07152F] flex items-center justify-center shadow-lg mb-2.5">
                        <Trophy className="w-6 h-6" />
                      </div>
                      {isNewRecord && (
                        <span className="mb-1 px-2.5 py-0.5 rounded-md bg-[#F5B916]/20 border border-[#F5B916]/50 text-[#F5B916] text-[10px] font-bold uppercase tracking-wider">
                          Yangi shaxsiy rekord!
                        </span>
                      )}
                      <h3 className="font-display text-2xl font-extrabold text-white font-mono-num">
                        {score} ball
                      </h3>
                      <p className="text-xs text-slate-200 mt-1">
                        Jami {caughtCount} ta element · {giftsCount} ta Yangi yil sovg‘asi yig‘ildi
                      </p>

                      {/* +10 IDUM Coin Status Banner */}
                      {isEligibleStudent && (
                        <div className="mt-3 w-full max-w-sm rounded-xl px-3.5 py-2.5 border text-xs font-semibold flex items-center justify-center gap-2 bg-white/10 border-white/20 text-white">
                          {rewardStatus === 'claiming' && (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin text-[#F5B916] shrink-0" />
                              <span>+10 IDUM Coin hisobingizga o‘tkazilmoqda...</span>
                            </>
                          )}
                          {(rewardStatus === 'awarded' || rewardStatus === 'already_claimed') && (
                            <>
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                              <span className="text-emerald-200">
                                {rewardStatus === 'awarded'
                                  ? 'Tabriklaymiz! +10 IDUM Coin balansingizga qo‘shildi!'
                                  : 'Ushbu 10 daqiqalik sessiya uchun +10 IDUM Coin berilgan.'}
                              </span>
                            </>
                          )}
                          {rewardStatus === 'no_activity' && (
                            <span className="text-amber-200">
                              Coin olish uchun o‘yin davomida kamida 1 ta element yig‘ish kerak.
                            </span>
                          )}
                          {rewardStatus === 'error' && (
                            <div className="flex flex-col items-center gap-2">
                              <span className="text-red-200">
                                {rewardError || 'Mukofotni yozishda xatolik yuz berdi.'}
                              </span>
                              <button
                                type="button"
                                onClick={() => void attemptClaimReward()}
                                className="px-3 py-1 rounded-lg bg-[#F5B916] text-[#07152F] text-xs font-bold"
                              >
                                Qayta yuborish (+10 Coin)
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="mt-4 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={startNewRound}
                          className="h-10 px-5 rounded-xl bg-[#F5B916] hover:bg-[#FFD24C] text-[#07152F] text-sm font-bold inline-flex items-center gap-2 transition-colors"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>Yangi 10 daqiqa</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleCloseModal}
                          className="h-10 px-4 rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors"
                        >
                          Yopish
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
};
