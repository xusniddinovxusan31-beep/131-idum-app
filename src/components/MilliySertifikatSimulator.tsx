import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Calculator,
  CheckCircle2,
  Clock,
  GraduationCap,
  Play,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  MILLIY_SERTIFIKAT_SUBJECTS,
  MilliySertifikatEvaluation,
  MilliySertifikatSubjectConfig,
  calculateMilliySertifikatResult,
} from '../data/milliySertifikatBank';
import {
  formatFirestoreErrorUz,
  submitMilliySertifikatAttempt,
} from '../services/schoolService';
import { MilliySertifikatAttempt, UserAccount } from '../types/school';

interface MilliySertifikatSimulatorProps {
  student: UserAccount;
  attempts: MilliySertifikatAttempt[];
  onNotify: (msg: string) => void;
}

export const MilliySertifikatSimulator: React.FC<MilliySertifikatSimulatorProps> = ({
  student,
  attempts,
  onNotify,
}) => {
  const [activeSubjectCfg, setActiveSubjectCfg] = useState<MilliySertifikatSubjectConfig | null>(
    null
  );
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [selectedAnswers, setSelectedAnswers] = useState<number[]>([]);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [startedAtMs, setStartedAtMs] = useState<number>(0);
  const [resultView, setResultView] = useState<{
    subjectCfg: MilliySertifikatSubjectConfig;
    answers: number[];
    correctCount: number;
    evaluation: MilliySertifikatEvaluation;
    durationSeconds: number;
  } | null>(null);
  const [savingAttempt, setSavingAttempt] = useState(false);

  // Interactive Certificate / DTM Calculator state
  const [calcScore, setCalcScore] = useState<number>(68);
  const [calcMaxDtmBall, setCalcMaxDtmBall] = useState<number>(93);

  const calcPreview = useMemo(() => {
    let grade: string = 'Sertifikatsiz';
    let pct = 0;
    if (calcScore >= 70) {
      grade = 'A+';
      pct = 100;
    } else if (calcScore >= 65) {
      grade = 'A';
      pct = 100;
    } else if (calcScore >= 60) {
      grade = 'B+';
      pct = Math.round((calcScore / 65) * 100);
    } else if (calcScore >= 55) {
      grade = 'B';
      pct = Math.round((calcScore / 65) * 100);
    } else if (calcScore >= 50) {
      grade = 'C+';
      pct = Math.round((calcScore / 65) * 100);
    } else if (calcScore >= 46) {
      grade = 'C';
      pct = Math.round((calcScore / 65) * 100);
    }
    const dtmBall = ((calcMaxDtmBall * Math.min(100, pct)) / 100).toFixed(1);
    return { grade, pct: Math.min(100, pct), dtmBall };
  }, [calcScore, calcMaxDtmBall]);

  const bestBySubject = useMemo(() => {
    const map = new Map<string, MilliySertifikatAttempt>();
    for (const att of attempts) {
      const prev = map.get(att.subject);
      if (!prev || att.estimatedScore > prev.estimatedScore) {
        map.set(att.subject, att);
      }
    }
    return map;
  }, [attempts]);

  const startTest = (cfg: MilliySertifikatSubjectConfig) => {
    setResultView(null);
    setActiveSubjectCfg(cfg);
    setCurrentIdx(0);
    setSelectedAnswers(cfg.questions.map(() => -1));
    setSecondsLeft(cfg.durationMinutes * 60);
    setStartedAtMs(Date.now());
  };

  const finishExam = async () => {
    if (!activeSubjectCfg || savingAttempt) return;
    const total = activeSubjectCfg.questions.length;
    let correctCount = 0;
    activeSubjectCfg.questions.forEach((q, i) => {
      if (selectedAnswers[i] === q.correctIndex) correctCount += 1;
    });
    const evaluation = calculateMilliySertifikatResult(correctCount, total);
    const durationSeconds = Math.max(
      1,
      Math.round((Date.now() - startedAtMs) / 1000)
    );

    setSavingAttempt(true);
    try {
      await submitMilliySertifikatAttempt({
        student,
        subject: activeSubjectCfg.subject,
        correctCount,
        totalQuestions: total,
        percentage: evaluation.percentage,
        estimatedScore: evaluation.estimatedScore,
        gradeLevel: evaluation.gradeLevel,
        durationSeconds,
      });
      onNotify(
        `${activeSubjectCfg.subject} bo‘yicha Milliy sertifikat natijasi saqlandi: ${evaluation.estimatedScore} ball (${evaluation.gradeLevel}).`
      );
    } catch (err) {
      onNotify(formatFirestoreErrorUz(err, 'Natijani saqlashda xatolik yuz berdi.'));
    } finally {
      setSavingAttempt(false);
    }

    setResultView({
      subjectCfg: activeSubjectCfg,
      answers: selectedAnswers.slice(),
      correctCount,
      evaluation,
      durationSeconds,
    });
    setActiveSubjectCfg(null);
  };

  useEffect(() => {
    if (!activeSubjectCfg) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeSubjectCfg]);

  useEffect(() => {
    if (activeSubjectCfg && secondsLeft === 0 && startedAtMs > 0) {
      void finishExam();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, activeSubjectCfg]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // ACTIVE EXAM RUNNER VIEW
  if (activeSubjectCfg) {
    const q = activeSubjectCfg.questions[currentIdx];
    const answeredCount = selectedAnswers.filter((a) => a >= 0).length;

    return (
      <div className="space-y-5">
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <span className="text-xs font-bold text-[#C69214] uppercase tracking-wide">
                Milliy sertifikat simulyatori
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-[#0A1E3D]">
                {activeSubjectCfg.title}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-mono-num text-sm font-extrabold border ${
                  secondsLeft < 60
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : 'bg-[#0A1E3D] text-[#F2BA1D] border-[#0A1E3D]'
                }`}
              >
                <Clock className="w-4 h-4" />
                {formatTimer(secondsLeft)}
              </span>
              <button
                type="button"
                onClick={() => setActiveSubjectCfg(null)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Chiqish
              </button>
            </div>
          </div>

          {/* Question Navigator Grid */}
          <div className="flex flex-wrap gap-2">
            {activeSubjectCfg.questions.map((item, idx) => {
              const isCurrent = idx === currentIdx;
              const isDone = selectedAnswers[idx] >= 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`w-9 h-9 rounded-lg font-mono-num text-xs font-bold border transition-colors ${
                    isCurrent
                      ? 'bg-[#0A1E3D] text-[#F2BA1D] border-[#0A1E3D]'
                      : isDone
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {/* Current Question */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-bold text-[#0A1E3D] font-mono-num">
                Savol {currentIdx + 1} / {activeSubjectCfg.questions.length}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 font-semibold text-slate-700">
                {q.topic}
              </span>
            </div>
            <p className="text-base font-bold text-slate-900 leading-relaxed">{q.question}</p>

            <div className="space-y-2.5 pt-1">
              {q.options.map((opt, oIdx) => {
                const isSelected = selectedAnswers[currentIdx] === oIdx;
                const letter = ['A', 'B', 'C', 'D'][oIdx];
                return (
                  <button
                    key={oIdx}
                    type="button"
                    onClick={() =>
                      setSelectedAnswers((prev) =>
                        prev.map((v, i) => (i === currentIdx ? oIdx : v))
                      )
                    }
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm flex items-center gap-3 transition-all ${
                      isSelected
                        ? 'border-[#0A1E3D] bg-[#0A1E3D] text-white font-semibold'
                        : 'border-slate-200 bg-white hover:border-[#0A1E3D]/40 text-slate-800'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-extrabold shrink-0 ${
                        isSelected
                          ? 'bg-[#F2BA1D] text-[#0A1E3D]'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {letter}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Oldingi
              </button>
              <button
                type="button"
                disabled={currentIdx >= activeSubjectCfg.questions.length - 1}
                onClick={() =>
                  setCurrentIdx((i) => Math.min(activeSubjectCfg.questions.length - 1, i + 1))
                }
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Keyingi
              </button>
            </div>
            <button
              type="button"
              disabled={savingAttempt}
              onClick={finishExam}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A1E3D] text-white text-xs font-bold hover:bg-[#133568] disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4 text-[#F2BA1D]" />
              {savingAttempt
                ? 'Natija hisoblanmoqda...'
                : `Yakunlash (${answeredCount}/${activeSubjectCfg.questions.length})`}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // RESULT VIEW
  if (resultView) {
    const { subjectCfg, answers, correctCount, evaluation, durationSeconds } = resultView;
    const total = subjectCfg.questions.length;
    return (
      <div className="space-y-6">
        <div className="rounded-2xl bg-gradient-to-br from-[#0A1E3D] to-[#133568] text-white p-6 sm:p-7 shadow-sm space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-[#F2BA1D] uppercase tracking-wider">
                Milliy sertifikat natijasi
              </p>
              <h2 className="text-2xl font-extrabold mt-1">{subjectCfg.title}</h2>
              <p className="text-sm text-slate-200 mt-1">{evaluation.privilegeNote}</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => startTest(subjectCfg)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F2BA1D] text-[#0A1E3D] text-xs font-extrabold hover:bg-amber-300"
              >
                <RotateCcw className="w-4 h-4" />
                Qayta topshirish
              </button>
              <button
                type="button"
                onClick={() => setResultView(null)}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold"
              >
                Fanlarga qaytish
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-white/10 border border-white/15 p-3.5 text-center">
              <p className="text-xs text-slate-300">To‘g‘ri javoblar</p>
              <p className="font-mono-num text-2xl font-extrabold text-white mt-0.5">
                {correctCount}/{total}
              </p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 p-3.5 text-center">
              <p className="text-xs text-slate-300">Natija foizi</p>
              <p className="font-mono-num text-2xl font-extrabold text-[#F2BA1D] mt-0.5">
                {evaluation.percentage}%
              </p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 p-3.5 text-center">
              <p className="text-xs text-slate-300">Sertifikat bali</p>
              <p className="font-mono-num text-2xl font-extrabold text-emerald-300 mt-0.5">
                {evaluation.estimatedScore} ball
              </p>
            </div>
            <div className="rounded-xl bg-[#F2BA1D]/15 border border-[#F2BA1D]/40 p-3.5 text-center">
              <p className="text-xs text-[#F2BA1D]">Daraja</p>
              <p className="font-mono-num text-2xl font-extrabold text-[#F2BA1D] mt-0.5">
                {evaluation.gradeLevel}
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-300 font-mono-num">
            Sarflangan vaqt: {Math.floor(durationSeconds / 60)} daqiqa {durationSeconds % 60} soniya · OTM kirish testidagi ekvivalenti: {evaluation.dtmEquivalentPercent}%
          </p>
        </div>

        {/* Detailed Question Breakdown */}
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-bold text-[#0A1E3D]">Savollar bo‘yicha tahlil</h3>
          <div className="space-y-3">
            {subjectCfg.questions.map((q, idx) => {
              const userAns = answers[idx];
              const isCorrect = userAns === q.correctIndex;
              return (
                <div
                  key={q.id}
                  className={`rounded-xl border p-4 space-y-2 ${
                    isCorrect
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-red-200 bg-red-50/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-bold text-slate-900">
                      {idx + 1}. {q.question}
                    </p>
                    {isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-600 shrink-0" />
                    )}
                  </div>
                  <div className="text-xs space-y-1">
                    <p>
                      <span className="text-slate-500">Sizning javobingiz:</span>{' '}
                      <strong className={isCorrect ? 'text-emerald-800' : 'text-red-700'}>
                        {userAns >= 0
                          ? `${['A', 'B', 'C', 'D'][userAns]}) ${q.options[userAns]}`
                          : 'Belgilanmagan'}
                      </strong>
                    </p>
                    {!isCorrect && (
                      <p>
                        <span className="text-slate-500">To‘g‘ri javob:</span>{' '}
                        <strong className="text-emerald-800">
                          {['A', 'B', 'C', 'D'][q.correctIndex]}) {q.options[q.correctIndex]}
                        </strong>
                      </p>
                    )}
                    <p className="text-slate-600 pt-1">{q.explanation}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // MAIN SUBJECTS + CALCULATOR + HISTORY VIEW
  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-to-r from-[#0A1E3D] via-[#0F2A54] to-[#133568] text-white p-6 sm:p-7 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F2BA1D]/15 text-[#F2BA1D] text-xs font-bold">
              <GraduationCap className="w-4 h-4" />
              9–11-sinflar uchun tayyorgarlik markazi
            </span>
            <h2 className="text-2xl font-extrabold">Milliy sertifikat simulyatori</h2>
            <p className="text-sm text-slate-200 max-w-2xl">
              7 ta asosiy fan bo‘yicha imtihon formatidagi testlarni yeching, natija foizi va A+/A/B+/B/C+ sertifikat darajangizni real vaqtda hisoblang.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-center">
              <p className="text-[11px] text-slate-200">Topshirilgan test</p>
              <p className="font-mono-num text-2xl font-bold text-[#F2BA1D]">
                {attempts.length} ta
              </p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-center">
              <p className="text-[11px] text-slate-200">Eng yaxshi ball</p>
              <p className="font-mono-num text-2xl font-bold text-emerald-300">
                {attempts.length > 0
                  ? Math.max(...attempts.map((a) => a.estimatedScore))
                  : 0}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7 Subjects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {MILLIY_SERTIFIKAT_SUBJECTS.map((cfg) => {
          const best = bestBySubject.get(cfg.subject);
          return (
            <div
              key={cfg.subject}
              className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 flex flex-col justify-between gap-4 hover:border-[#0A1E3D]/35 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-md bg-[#0A1E3D] text-[#F2BA1D] text-xs font-bold">
                    {cfg.subject}
                  </span>
                  <span className="text-xs font-mono-num text-slate-500">
                    {cfg.questions.length} savol · {cfg.durationMinutes} daq
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{cfg.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{cfg.subtitle}</p>
              </div>

              <div className="space-y-3">
                {best ? (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 flex items-center justify-between text-xs">
                    <span className="text-emerald-900 font-semibold">Eng yaxshi natija:</span>
                    <span className="font-mono-num font-extrabold text-emerald-800">
                      {best.estimatedScore} ball ({best.gradeLevel})
                    </span>
                  </div>
                ) : (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-500">
                    Hali ushbu fandan sinov topshirilmagan
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => startTest(cfg)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0A1E3D] hover:bg-[#133568] text-white text-xs font-bold transition-colors"
                >
                  <Play className="w-3.5 h-3.5 text-[#F2BA1D]" />
                  Simulyatorni boshlash
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Certificate Level & DTM Score Calculator + History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-[#C69214]" />
            <h3 className="text-base font-bold text-[#0A1E3D]">
              Sertifikat darajasi va DTM kalkulyatori
            </h3>
          </div>
          <p className="text-xs text-slate-500">
            To‘plagan ballingizga mos sertifikat darajasi (A+, A, B+, B, C+, C) va kirish imtihonidagi imtiyoz ballini hisoblang.
          </p>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                <span>Sertifikat bali (Rash modeli)</span>
                <span className="font-mono-num font-bold text-[#0A1E3D]">{calcScore} ball</span>
              </div>
              <input
                type="range"
                min={30}
                max={85}
                value={calcScore}
                onChange={(e) => setCalcScore(Number(e.target.value))}
                className="w-full accent-[#0A1E3D]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                OTM blokidagi fan maksimal bali
              </label>
              <select
                value={calcMaxDtmBall}
                onChange={(e) => setCalcMaxDtmBall(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
              >
                <option value={93}>1-fan (3.1 × 30 = 93 ball)</option>
                <option value={63}>2-fan (2.1 × 30 = 63 ball)</option>
                <option value={33}>Majburiy fan (1.1 × 30 = 33 ball)</option>
              </select>
            </div>

            <div className="rounded-xl bg-[#0A1E3D] text-white p-4 grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-[11px] text-slate-300">Daraja</p>
                <p className="font-mono-num text-xl font-extrabold text-[#F2BA1D]">
                  {calcPreview.grade}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-300">Imtiyoz %</p>
                <p className="font-mono-num text-xl font-extrabold text-white">
                  {calcPreview.pct}%
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-300">DTM bali</p>
                <p className="font-mono-num text-xl font-extrabold text-emerald-300">
                  {calcPreview.dtmBall}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#0A1E3D] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#C69214]" />
              Sinovlar tarixi ({attempts.length})
            </h3>
          </div>

          {attempts.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50 text-xs text-slate-500">
              Yuqoridagi fanlardan birini tanlab birinchi Milliy sertifikat sinovini topshiring.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Fan</th>
                    <th className="py-2 pr-3">To‘g‘ri</th>
                    <th className="py-2 pr-3">Foiz</th>
                    <th className="py-2 pr-3">Sertifikat bali</th>
                    <th className="py-2">Daraja</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono-num">
                  {attempts.slice(0, 15).map((att) => (
                    <tr key={att.id}>
                      <td className="py-2.5 pr-3 font-sans font-bold text-slate-900">
                        {att.subject}
                      </td>
                      <td className="py-2.5 pr-3">
                        {att.correctCount}/{att.totalQuestions}
                      </td>
                      <td className="py-2.5 pr-3">{att.percentage}%</td>
                      <td className="py-2.5 pr-3 font-bold text-[#0A1E3D]">
                        {att.estimatedScore} ball
                      </td>
                      <td className="py-2.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-bold">
                          <Award className="w-3 h-3 text-[#C69214]" />
                          {att.gradeLevel}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
