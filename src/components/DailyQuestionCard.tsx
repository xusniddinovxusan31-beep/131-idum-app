import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Coins, Flame, HelpCircle, Trophy, XCircle } from 'lucide-react';
import {
  getDailyQuestionForDate,
  getStartOfWeekIsoDateLocal,
  getTodayIsoDateLocal,
} from '../data/dailyQuestionsCatalog';
import {
  formatFirestoreErrorUz,
  submitDailyQuestionAnswerByStudent,
} from '../services/schoolService';
import { DailyQuestionAnswer, StudentRanking, UserAccount } from '../types/school';

interface DailyQuestionCardProps {
  student: UserAccount;
  dailyAnswers: DailyQuestionAnswer[];
  rankings: StudentRanking[];
  onCoinFeedback?: (msg: string) => void;
}

export const DailyQuestionCard: React.FC<DailyQuestionCardProps> = ({
  student,
  dailyAnswers,
  rankings,
  onCoinFeedback,
}) => {
  const todayIso = useMemo(() => getTodayIsoDateLocal(), []);
  const weekStartIso = useMemo(() => getStartOfWeekIsoDateLocal(), []);
  const question = useMemo(() => getDailyQuestionForDate(todayIso), [todayIso]);

  const myAnswerToday = useMemo(
    () =>
      dailyAnswers.find(
        (a) => a.id === `${todayIso}_${student.uid}` || (a.date === todayIso && a.studentId === student.uid)
      ) || null,
    [dailyAnswers, todayIso, student.uid]
  );

  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const weeklyActiveClasses = useMemo(() => {
    const classStats = new Map<
      string,
      {
        classId: string;
        className: string;
        weeklyPoints: number;
        correctCount: number;
        participants: Set<string>;
      }
    >();

    // Seed known active classes from rankings so classes appear cleanly even early in the week
    for (const r of rankings) {
      if (!r.classId || !r.className) continue;
      if (!classStats.has(r.classId)) {
        classStats.set(r.classId, {
          classId: r.classId,
          className: r.className,
          weeklyPoints: 0,
          correctCount: 0,
          participants: new Set<string>(),
        });
      }
    }

    if (student.classId && student.className && !classStats.has(student.classId)) {
      classStats.set(student.classId, {
        classId: student.classId,
        className: student.className,
        weeklyPoints: 0,
        correctCount: 0,
        participants: new Set<string>(),
      });
    }

    for (const ans of dailyAnswers) {
      if (ans.date < weekStartIso) continue;
      const cid = ans.classId || ans.className;
      if (!cid) continue;
      const entry = classStats.get(cid) || {
        classId: cid,
        className: ans.className || 'Sinf',
        weeklyPoints: 0,
        correctCount: 0,
        participants: new Set<string>(),
      };
      entry.weeklyPoints += ans.isCorrect ? 5 : 1;
      if (ans.isCorrect) entry.correctCount += 1;
      entry.participants.add(ans.studentId);
      classStats.set(cid, entry);
    }

    return Array.from(classStats.values())
      .map((c) => ({
        classId: c.classId,
        className: c.className,
        weeklyPoints: c.weeklyPoints,
        correctCount: c.correctCount,
        participantsCount: c.participants.size,
      }))
      .sort(
        (a, b) =>
          b.weeklyPoints - a.weeklyPoints ||
          b.correctCount - a.correctCount ||
          a.className.localeCompare(b.className)
      )
      .slice(0, 5);
  }, [dailyAnswers, weekStartIso, rankings, student.classId, student.className]);

  const handleSubmit = async () => {
    if (pickedIndex === null || myAnswerToday || submitting) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await submitDailyQuestionAnswerByStudent({
        student,
        date: todayIso,
        questionId: question.id,
        subject: question.subject,
        selectedIndex: pickedIndex,
        correctIndex: question.correctIndex,
      });
      if (onCoinFeedback) {
        onCoinFeedback(
          res.isCorrect
            ? 'Kun savoliga to‘g‘ri javob berdingiz! +5 IDUM Coin hisobingizga qo‘shildi.'
            : 'Javobingiz qayd etildi. Ertaga yangi Kun savolida yana urinib ko‘ring!'
        );
      }
    } catch (err) {
      setErrorMsg(formatFirestoreErrorUz(err, 'Javobni yuborishda xatolik yuz berdi.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* KUN SAVOLI CARD */}
      <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6 flex flex-col justify-between space-y-4">
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-[#0A1E3D] text-[#F2BA1D] flex items-center justify-center shrink-0">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#0A1E3D]">Kun savoli</h3>
                <p className="text-xs text-slate-500 font-mono-num">{todayIso} · Har kuni 1 ta savol</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-md bg-slate-100 text-[#0A1E3D] text-xs font-bold">
                {question.subject}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-100 text-amber-900 text-xs font-extrabold font-mono-num">
                <Coins className="w-3.5 h-3.5 text-[#C69214]" />
                +5 Coin
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
            <p className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
              {question.question}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {question.options.map((opt, idx) => {
              const letter = ['A', 'B', 'C', 'D'][idx];
              const isAnswered = Boolean(myAnswerToday);
              const isSelected = isAnswered
                ? myAnswerToday?.selectedIndex === idx
                : pickedIndex === idx;
              const isRight = idx === question.correctIndex;

              let btnClass =
                'border-slate-200 bg-white hover:border-[#0A1E3D]/50 text-slate-800';
              if (isAnswered) {
                if (isRight) {
                  btnClass = 'border-emerald-400 bg-emerald-50 text-emerald-950 font-semibold';
                } else if (isSelected && !isRight) {
                  btnClass = 'border-red-300 bg-red-50 text-red-900';
                } else {
                  btnClass = 'border-slate-200 bg-slate-50/70 text-slate-500';
                }
              } else if (isSelected) {
                btnClass =
                  'border-[#0A1E3D] bg-[#0A1E3D]/5 text-[#0A1E3D] ring-1 ring-[#0A1E3D] font-semibold';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isAnswered || submitting}
                  onClick={() => setPickedIndex(idx)}
                  className={`text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm flex items-center gap-2.5 transition-all ${btnClass}`}
                >
                  <span
                    className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold shrink-0 ${
                      isAnswered && isRight
                        ? 'bg-emerald-600 text-white'
                        : isAnswered && isSelected && !isRight
                          ? 'bg-red-600 text-white'
                          : isSelected
                            ? 'bg-[#0A1E3D] text-[#F2BA1D]'
                            : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {letter}
                  </span>
                  <span className="flex-1 leading-snug">{opt}</span>
                </button>
              );
            })}
          </div>

          {errorMsg && (
            <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {errorMsg}
            </p>
          )}
        </div>

        {myAnswerToday ? (
          <div
            className={`rounded-xl border p-3.5 text-xs space-y-1 ${
              myAnswerToday.isCorrect
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-amber-50 border-amber-200 text-amber-950'
            }`}
          >
            <div className="flex items-center justify-between gap-2 font-bold">
              <span className="inline-flex items-center gap-1.5">
                {myAnswerToday.isCorrect ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    To‘g‘ri javob! +5 IDUM Coin olindi
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-amber-700" />
                    Bu safar noto‘g‘ri — to‘g‘ri javob: {['A', 'B', 'C', 'D'][question.correctIndex]}
                  </>
                )}
              </span>
            </div>
            <p className="text-slate-700 leading-relaxed">{question.explanation}</p>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-xs text-slate-500">
              {question.difficulty} daraja · To‘g‘ri javob uchun +5 Coin
            </span>
            <button
              type="button"
              disabled={pickedIndex === null || submitting}
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0A1E3D] text-white text-xs font-bold hover:bg-[#133568] disabled:opacity-45 transition-colors"
            >
              <Coins className="w-4 h-4 text-[#F2BA1D]" />
              {submitting ? 'Tekshirilmoqda...' : 'Javobni yuborish'}
            </button>
          </div>
        )}
      </section>

      {/* HAFTANING ENG FAOL SINFLARI MINI-REYTINGI */}
      <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6 flex flex-col justify-between space-y-4">
        <div>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#0A1E3D] flex items-center gap-2">
                <Flame className="w-5 h-5 text-[#C69214]" />
                Haftaning eng faol sinflari
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                «Kun savoli»dagi haftalik faollik va to‘g‘ri javoblar reytingi
              </p>
            </div>
            <Trophy className="w-5 h-5 text-[#C69214] shrink-0" />
          </div>

          {weeklyActiveClasses.length === 0 ? (
            <div className="py-10 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500">
              Haftalik sinflar reytingi birinchi javoblardan so‘ng shakllanadi.
            </div>
          ) : (
            <div className="space-y-2.5">
              {weeklyActiveClasses.map((cls, idx) => {
                const isMyClass = cls.classId === student.classId || cls.className === student.className;
                return (
                  <div
                    key={cls.classId}
                    className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 ${
                      isMyClass
                        ? 'bg-[#0A1E3D] text-white border-[#0A1E3D]'
                        : 'bg-slate-50/70 text-slate-900 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold font-mono-num shrink-0 ${
                          idx === 0
                            ? 'bg-[#F2BA1D] text-[#0A1E3D]'
                            : idx === 1
                              ? 'bg-slate-200 text-slate-800'
                              : idx === 2
                                ? 'bg-amber-200 text-amber-900'
                                : isMyClass
                                  ? 'bg-white/15 text-white'
                                  : 'bg-slate-200/70 text-slate-600'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">
                          {cls.className} {isMyClass ? '(Sizning sinfingiz)' : ''}
                        </p>
                        <p
                          className={`text-[11px] font-mono-num ${
                            isMyClass ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {cls.participantsCount} o‘quvchi · {cls.correctCount} to‘g‘ri javob
                        </p>
                      </div>
                    </div>
                    <span
                      className={`font-mono-num text-sm font-extrabold shrink-0 ${
                        isMyClass ? 'text-[#F2BA1D]' : 'text-[#0A1E3D]'
                      }`}
                    >
                      {cls.weeklyPoints} ball
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-xl bg-amber-50/80 border border-amber-200 px-3.5 py-2.5 flex items-center gap-2 text-xs text-amber-950">
          <Award className="w-4 h-4 text-[#C69214] shrink-0" />
          <span>Har kunlik to‘g‘ri javob sinfingizga +5 ball va sizga +5 IDUM Coin keltiradi.</span>
        </div>
      </section>
    </div>
  );
};
