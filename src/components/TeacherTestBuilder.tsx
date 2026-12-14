import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  FileText,
  Plus,
  Printer,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  createOnlineTestByTeacher,
  formatFirestoreErrorUz,
} from '../services/schoolService';
import { OnlineTestQuestion, SchoolClass, UserAccount } from '../types/school';
import {
  escapeExportHtml,
  exportWordDocument,
  printOfficialHtmlDocument,
} from '../utils/exportUtils';

interface TeacherTestBuilderProps {
  teacher: UserAccount;
  classes: SchoolClass[];
  assignedSubjects: string[];
  onNotify: (type: 'success' | 'warning', text: string) => void;
  onPublishedSuccess?: () => void;
}

function buildStarterQuestionsByTopic(
  topic: string,
  subject: string,
  count: number
): OnlineTestQuestion[] {
  const cleanTopic = topic.trim() || subject || 'Mavzu';
  const cleanSubject = subject.trim() || 'Fan';
  const stems = [
    `${cleanTopic} mavzusining asosiy tushunchasi qaysi javobda to‘g‘ri berilgan?`,
    `${cleanSubject} fanida "${cleanTopic}" qoidasini qo‘llashda birinchi qadam qaysi?`,
    `Quyidagi xossalardan qaysi biri "${cleanTopic}" uchun o‘rinli hisoblanadi?`,
    `"${cleanTopic}" bo‘yicha keltirilgan misollardan to‘g‘ri natijani aniqlang.`,
    `${cleanTopic} mavzusi doirasidagi noto‘g‘ri (xato) fikrni toping.`,
    `${cleanTopic} tushunchasining amaliy ahamiyati nimada namoyon bo‘ladi?`,
    `Berilgan shartlar asosida "${cleanTopic}" bo‘yicha to‘g‘ri formulani/qoidani tanlang.`,
    `"${cleanTopic}" mavzusida uchraydigan asosiy birlik yoki atama qaysi?`,
    `Quyidagi bog‘lanishlardan qaysi biri "${cleanTopic}" ga bevosita tegishli?`,
    `${cleanTopic} masalasini yechishda qaysi usul eng maqbul sanaladi?`,
  ];

  return Array.from({ length: count }, (_, idx) => ({
    question: `${idx + 1}. ${stems[idx % stems.length]}`,
    options: [
      `To‘g‘ri ta’rif / yechim (${cleanTopic})`,
      `Noto‘g‘ri muqobil variant B`,
      `Noto‘g‘ri muqobil variant C`,
      `Noto‘g‘ri muqobil variant D`,
    ],
    correctIndex: 0,
  }));
}

export const TeacherTestBuilder: React.FC<TeacherTestBuilderProps> = ({
  teacher,
  classes,
  assignedSubjects,
  onNotify,
  onPublishedSuccess,
}) => {
  const [classId, setClassId] = useState<string>(() => classes[0]?.id || '');
  const [subject, setSubject] = useState<string>(() => assignedSubjects[0] || '');
  const [topic, setTopic] = useState<string>('');
  const [targetCount, setTargetCount] = useState<number>(5);
  const [durationMinutes, setDurationMinutes] = useState<number>(15);
  const [coinReward, setCoinReward] = useState<number>(20);
  const [includeAnswerKeyInExport, setIncludeAnswerKeyInExport] = useState<boolean>(true);
  const [questions, setQuestions] = useState<OnlineTestQuestion[]>(() =>
    Array.from({ length: 5 }, () => ({
      question: '',
      options: ['', '', '', ''],
      correctIndex: 0,
    }))
  );
  const [submitting, setSubmitting] = useState(false);

  const effectiveClassId = useMemo(
    () => (classes.some((c) => c.id === classId) ? classId : classes[0]?.id || ''),
    [classes, classId]
  );

  const effectiveSubject = useMemo(() => {
    if (assignedSubjects.length === 0) return subject;
    return assignedSubjects.includes(subject) ? subject : assignedSubjects[0];
  }, [assignedSubjects, subject]);

  const handleApplyQuestionCount = (nextCount: number) => {
    const clamped = Math.max(1, Math.min(20, nextCount));
    setTargetCount(clamped);
    setQuestions((prev) => {
      if (prev.length === clamped) return prev;
      if (prev.length > clamped) return prev.slice(0, clamped);
      const extra = Array.from({ length: clamped - prev.length }, () => ({
        question: '',
        options: ['', '', '', ''],
        correctIndex: 0,
      }));
      return [...prev, ...extra];
    });
  };

  const handleGenerateDraftTemplate = () => {
    const generated = buildStarterQuestionsByTopic(
      topic,
      effectiveSubject || 'Fan',
      targetCount
    );
    setQuestions(generated);
    onNotify(
      'success',
      `${targetCount} ta savoldan iborat shablon yaratildi. Savol va variantlarni moslashtirishingiz mumkin.`
    );
  };

  const buildTestDocumentHtml = () => {
    const cls = classes.find((c) => c.id === effectiveClassId);
    const teacherName = `${teacher.firstName} ${teacher.lastName}`;
    const validQuestions = questions.filter((q) => q.question.trim().length > 0);
    const itemsToRender = validQuestions.length > 0 ? validQuestions : questions;

    const qHtml = itemsToRender
      .map((q, idx) => {
        const optsHtml = q.options
          .map(
            (opt, oIdx) =>
              `<div style="margin:2px 0 2px 14px;"><strong>${['A', 'B', 'C', 'D'][oIdx]})</strong> ${escapeExportHtml(
                opt || '__________________'
              )}</div>`
          )
          .join('');
        return `<div class="q-block">
          <div><strong>${idx + 1}.</strong> ${escapeExportHtml(q.question || 'Savol matni...')}</div>
          ${optsHtml}
        </div>`;
      })
      .join('');

    const answerKeyHtml = includeAnswerKeyInExport
      ? `<div class="meta-box" style="margin-top:16px;">
          <strong>Javoblar kaliti (O‘qituvchi uchun):</strong><br/>
          ${itemsToRender
            .map((q, idx) => `${idx + 1}-${['A', 'B', 'C', 'D'][q.correctIndex] || 'A'}`)
            .join(' &nbsp;|&nbsp; ')}
        </div>`
      : '';

    return `
      <div class="meta-box">
        <strong>Fan:</strong> ${escapeExportHtml(effectiveSubject || 'Fan')} &nbsp;·&nbsp;
        <strong>Sinf:</strong> ${escapeExportHtml(cls?.name || 'Sinf')} &nbsp;·&nbsp;
        <strong>Vaqt:</strong> ${durationMinutes} daqiqa &nbsp;·&nbsp;
        <strong>Savollar soni:</strong> ${itemsToRender.length} ta<br/>
        <strong>Tuzuvchi o‘qituvchi:</strong> ${escapeExportHtml(teacherName)}
      </div>
      ${qHtml}
      ${answerKeyHtml}
    `;
  };

  const handleDownloadWord = () => {
    const cls = classes.find((c) => c.id === effectiveClassId);
    const title = topic.trim() || `${effectiveSubject || 'Fan'} bo‘yicha nazorat testi`;
    exportWordDocument({
      filename: `131-idum-test-${(cls?.name || 'sinf').toLowerCase()}.doc`,
      title,
      subtitle: `${cls?.name || ''} sinfi · ${effectiveSubject || 'Fan'} · ${questions.length} ta savol`,
      bodyHtml: buildTestDocumentHtml(),
    });
    onNotify('success', 'Test varianti Word (.doc) formatida yuklab olindi.');
  };

  const handlePrintPdf = () => {
    const cls = classes.find((c) => c.id === effectiveClassId);
    const title = topic.trim() || `${effectiveSubject || 'Fan'} bo‘yicha nazorat testi`;
    printOfficialHtmlDocument({
      title,
      subtitle: `${cls?.name || ''} sinfi · ${effectiveSubject || 'Fan'} · ${durationMinutes} daqiqa`,
      bodyHtml: buildTestDocumentHtml(),
      landscape: false,
    });
  };

  const handlePublishOnline = async (e: React.FormEvent) => {
    e.preventDefault();
    const cls = classes.find((c) => c.id === effectiveClassId);
    if (!cls || !effectiveSubject.trim()) {
      onNotify('warning', 'Iltimos, sinf va fanni tanlang.');
      return;
    }
    const cleanTitle = topic.trim();
    if (cleanTitle.length < 2) {
      onNotify('warning', 'Test mavzusi / nomini kiriting.');
      return;
    }
    const preparedQuestions = questions
      .map((q) => ({
        question: q.question.trim(),
        options: q.options.map((o) => o.trim()),
        correctIndex: q.correctIndex,
      }))
      .filter((q) => q.question.length >= 2 && q.options.every((o) => o.length >= 1));

    if (preparedQuestions.length === 0) {
      onNotify(
        'warning',
        'Kamida 1 ta to‘liq savol va barcha 4 ta variant (A, B, C, D) to‘ldirilishi kerak.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await createOnlineTestByTeacher({
        teacher,
        schoolClass: cls,
        subject: effectiveSubject,
        title: cleanTitle,
        description: `${cleanTitle} mavzusi bo‘yicha onlayn sinov`,
        durationMinutes,
        coinReward,
        questions: preparedQuestions,
      });
      onNotify(
        'success',
        `Test "${cls.name}" sinfiga onlayn yuborildi! O‘quvchilar "Onlayn testlar" bo‘limida yechishlari mumkin.`
      );
      if (onPublishedSuccess) onPublishedSuccess();
    } catch (err) {
      onNotify('warning', formatFirestoreErrorUz(err, 'Testni onlayn yuborishda xatolik yuz berdi.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#0A1E3D] flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-[#C69214]" />
              Professional Test tuzuvchi
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Mavzu va savollar soni bo‘yicha 4 variantli test tuzing, Word/PDF formatida yuklang yoki darhol sinfga onlayn yuboring.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadWord}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-[#0A1E3D] hover:bg-slate-50"
            >
              <FileText className="w-4 h-4 text-blue-700" />
              Word (.doc) yuklash
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-[#0A1E3D] hover:bg-slate-50"
            >
              <Printer className="w-4 h-4 text-[#C69214]" />
              PDF / Chop etish
            </button>
          </div>
        </div>

        <form onSubmit={handlePublishOnline} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Sinf</label>
              <select
                value={effectiveClassId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#0A1E3D] focus:outline-none"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Fan</label>
              <select
                value={effectiveSubject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#0A1E3D] focus:outline-none"
              >
                {assignedSubjects.length === 0 ? (
                  <option value={subject || 'Fan'}>{subject || 'Fan'}</option>
                ) : (
                  assignedSubjects.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Savollar soni</label>
              <select
                value={targetCount}
                onChange={(e) => handleApplyQuestionCount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono-num text-slate-900 bg-white focus:border-[#0A1E3D] focus:outline-none"
              >
                {[3, 5, 10, 15, 20].map((n) => (
                  <option key={n} value={n}>
                    {n} ta savol
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Vaqt (daqiqa)</label>
              <input
                type="number"
                min={2}
                max={180}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Math.max(2, Math.min(180, Number(e.target.value) || 15)))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono-num focus:border-[#0A1E3D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Mukofot (Coin)</label>
              <input
                type="number"
                min={5}
                max={200}
                step={5}
                value={coinReward}
                onChange={(e) => setCoinReward(Math.max(5, Math.min(200, Number(e.target.value) || 20)))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono-num focus:border-[#0A1E3D] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              required
              maxLength={180}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Test mavzusi yoki sarlavhasi (masalan: Nyuton qonunlari bo‘yicha nazorat testi)"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleGenerateDraftTemplate}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-100 border border-amber-300 text-xs font-bold text-[#0A1E3D] hover:bg-amber-200 whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-[#C69214]" />
              Mavzu bo‘yicha shablon yaratish
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-xs font-bold text-[#0A1E3D] font-mono-num">
              Savollar muharriri ({questions.length} / 20 ta)
            </span>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeAnswerKeyInExport}
                  onChange={(e) => setIncludeAnswerKeyInExport(e.target.checked)}
                  className="accent-[#0A1E3D] w-4 h-4"
                />
                Word/PDF ga javoblar kalitini qo‘shish
              </label>
              {questions.length < 20 && (
                <button
                  type="button"
                  onClick={() =>
                    setQuestions((prev) => [
                      ...prev,
                      { question: '', options: ['', '', '', ''], correctIndex: 0 },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0A1E3D] hover:bg-slate-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Savol qo‘shish
                </button>
              )}
            </div>
          </div>

          <div className="space-y-3">
            {questions.map((q, qIdx) => (
              <div
                key={qIdx}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0A1E3D] font-mono-num">
                    {qIdx + 1}-savol
                  </span>
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== qIdx))}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Olib tashlash
                    </button>
                  )}
                </div>

                <input
                  type="text"
                  maxLength={350}
                  value={q.question}
                  onChange={(e) => {
                    const val = e.target.value;
                    setQuestions((prev) =>
                      prev.map((item, i) => (i === qIdx ? { ...item, question: val } : item))
                    );
                  }}
                  placeholder={`${qIdx + 1}-savol matnini kiriting...`}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, oIdx) => (
                    <div key={oIdx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`tb-correct-${qIdx}`}
                        checked={q.correctIndex === oIdx}
                        onChange={() =>
                          setQuestions((prev) =>
                            prev.map((item, i) =>
                              i === qIdx ? { ...item, correctIndex: oIdx } : item
                            )
                          )
                        }
                        title="To‘g‘ri javob sifatida belgilash"
                        className="accent-[#0A1E3D] w-4 h-4 shrink-0"
                      />
                      <span className="text-xs font-bold text-slate-500 w-4">
                        {['A', 'B', 'C', 'D'][oIdx]}
                      </span>
                      <input
                        type="text"
                        maxLength={200}
                        value={opt}
                        onChange={(e) => {
                          const val = e.target.value;
                          setQuestions((prev) =>
                            prev.map((item, i) =>
                              i === qIdx
                                ? {
                                    ...item,
                                    options: item.options.map((o, j) => (j === oIdx ? val : o)),
                                  }
                                : item
                            )
                          );
                        }}
                        placeholder={`${['A', 'B', 'C', 'D'][oIdx]} variant`}
                        className={`flex-1 px-3 py-1.5 rounded-lg border text-xs bg-white focus:outline-none ${
                          q.correctIndex === oIdx
                            ? 'border-emerald-400 ring-1 ring-emerald-200'
                            : 'border-slate-300'
                        }`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              Onlayn yuborilganda o‘quvchilar testni yechadi — jurnal bahosi va +{coinReward} IDUM Coin avtomatik hisoblanadi.
            </p>
            <button
              type="submit"
              disabled={submitting || classes.length === 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A1E3D] text-white text-xs font-semibold hover:bg-[#133568] disabled:opacity-50"
            >
              <Send className="w-4 h-4 text-[#F2BA1D]" />
              {submitting ? 'Yuborilmoqda...' : 'Sinfga onlayn yuborish'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
