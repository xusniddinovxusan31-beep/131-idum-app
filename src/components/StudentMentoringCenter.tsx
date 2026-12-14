import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Coins,
  HelpCircle,
  MessageSquarePlus,
  Search,
  Send,
  ThumbsUp,
  Trash2,
  Users,
} from 'lucide-react';
import {
  acceptMentorAnswerByRequester,
  createMentorRequestByStudent,
  deleteMentorRequest,
  formatFirestoreErrorUz,
  submitMentorAnswerByStudent,
} from '../services/schoolService';
import { MentorAnswer, MentorRequest, UserAccount } from '../types/school';

interface StudentMentoringCenterProps {
  student: UserAccount;
  requests: MentorRequest[];
  answers: MentorAnswer[];
  onNotify: (msg: string) => void;
}

const MENTOR_SUBJECTS = [
  'Matematika',
  'Fizika',
  'Informatika',
  'Ingliz tili',
  'Kimyo',
  'Biologiya',
  'Ona tili',
  'Tarix',
  'Boshqa fan',
];

export const StudentMentoringCenter: React.FC<StudentMentoringCenterProps> = ({
  student,
  requests,
  answers,
  onNotify,
}) => {
  const [subject, setSubject] = useState<string>('Matematika');
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [creating, setCreating] = useState(false);

  const [filterStatus, setFilterStatus] = useState<'all' | 'open' | 'resolved'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const myAcceptedMentorCount = useMemo(
    () =>
      answers.filter((a) => a.mentorId === student.uid && a.isAccepted).length,
    [answers, student.uid]
  );

  const myMentorCoins = useMemo(
    () =>
      answers
        .filter((a) => a.mentorId === student.uid && a.isAccepted)
        .reduce((sum, a) => sum + (a.coinsAwarded || 0), 0),
    [answers, student.uid]
  );

  const topMentors = useMemo(() => {
    const map = new Map<
      string,
      { mentorId: string; mentorName: string; mentorClassName: string; acceptedCount: number; coins: number }
    >();
    for (const a of answers) {
      if (!a.isAccepted) continue;
      const cur = map.get(a.mentorId) || {
        mentorId: a.mentorId,
        mentorName: a.mentorName,
        mentorClassName: a.mentorClassName,
        acceptedCount: 0,
        coins: 0,
      };
      cur.acceptedCount += 1;
      cur.coins += a.coinsAwarded || 10;
      map.set(a.mentorId, cur);
    }
    return Array.from(map.values())
      .sort((a, b) => b.acceptedCount - a.acceptedCount || b.coins - a.coins)
      .slice(0, 5);
  }, [answers]);

  const answersByRequestId = useMemo(() => {
    const map = new Map<string, MentorAnswer[]>();
    for (const a of answers) {
      const list = map.get(a.requestId) || [];
      list.push(a);
      map.set(a.requestId, list);
    }
    return map;
  }, [answers]);

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter((r) => {
      if (filterStatus === 'open' && r.status === 'resolved') return false;
      if (filterStatus === 'resolved' && r.status !== 'resolved') return false;
      if (!q) return true;
      return `${r.title} ${r.description} ${r.subject} ${r.requesterName}`
        .toLowerCase()
        .includes(q);
    });
  }, [requests, filterStatus, searchQuery]);

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    try {
      await createMentorRequestByStudent({
        student,
        subject,
        title,
        description,
      });
      setTitle('');
      setDescription('');
      onNotify('Savolingiz Yordam markaziga joylandi. Sinfdoshlaringiz va maktab mentorlari javob berishadi!');
    } catch (err) {
      onNotify(formatFirestoreErrorUz(err, 'Savolni joylashda xatolik yuz berdi.'));
    } finally {
      setCreating(false);
    }
  };

  const handleSubmitAnswer = async (req: MentorRequest) => {
    const draft = (answerDrafts[req.id] || '').trim();
    if (draft.length < 5) {
      onNotify('Tushuntirish matni kamida 5 ta belgidan iborat bo‘lishi kerak.');
      return;
    }
    setBusyKey(`ans_${req.id}`);
    try {
      await submitMentorAnswerByStudent({
        mentor: student,
        request: req,
        content: draft,
      });
      setAnswerDrafts((prev) => ({ ...prev, [req.id]: '' }));
      onNotify('Tushuntirishingiz yuborildi! Savol egasi foydali deb topsa +10 IDUM Coin olasiz.');
    } catch (err) {
      onNotify(formatFirestoreErrorUz(err, 'Javob yuborishda xatolik yuz berdi.'));
    } finally {
      setBusyKey(null);
    }
  };

  const handleAcceptAnswer = async (req: MentorRequest, ans: MentorAnswer) => {
    setBusyKey(`acc_${ans.id}`);
    try {
      await acceptMentorAnswerByRequester({
        requester: student,
        request: req,
        answer: ans,
      });
      onNotify(
        `${ans.mentorName} ga +10 IDUM Coin va "Mentor" nishoni muvaffaqiyatli berildi!`
      );
    } catch (err) {
      onNotify(formatFirestoreErrorUz(err, 'Javobni tasdiqlashda xatolik yuz berdi.'));
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-[#0A1E3D] via-[#0F2A54] to-[#133568] text-white p-6 sm:p-7 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F2BA1D]/15 text-[#F2BA1D] text-xs font-bold">
              <Users className="w-4 h-4" />
              O‘zaro yordam va mentorlik tizimi
            </span>
            <h2 className="text-2xl font-extrabold">Yordam markazi (Mentorlik)</h2>
            <p className="text-sm text-slate-200 max-w-2xl">
              Tushunmagan mavzuingiz bo‘yicha savol qoldiring yoki boshqalarga qadamma-qadam tushuntirib bering. Foydali deb topilgan har bir yordam uchun <strong className="text-[#F2BA1D]">+10 IDUM Coin</strong> va <strong className="text-[#F2BA1D]">«Mentor» nishoni</strong> beriladi!
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-center">
              <p className="text-[11px] text-slate-200">Foydali yordamlarim</p>
              <p className="font-mono-num text-2xl font-extrabold text-[#F2BA1D]">
                {myAcceptedMentorCount} ta
              </p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-center">
              <p className="text-[11px] text-slate-200">Mentor Coin</p>
              <p className="font-mono-num text-2xl font-extrabold text-emerald-300">
                +{myMentorCoins}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Post Question + Top Mentors */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 space-y-4">
            <h3 className="text-base font-bold text-[#0A1E3D] flex items-center gap-2">
              <MessageSquarePlus className="w-5 h-5 text-[#C69214]" />
              Savol yoki yordam so‘rash
            </h3>
            <form onSubmit={handleCreateRequest} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Fan</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white focus:border-[#0A1E3D] focus:outline-none"
                >
                  {MENTOR_SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Mavzu / Qisqa sarlavha
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={180}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Masalan: Matematikadan kvadrat tenglamalar tushunmadim"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Qayeri qiyin bo‘lyapti?
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={5}
                  maxLength={2000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Masala sharti yoki tushunarsiz joyini batafsil yozing..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={creating}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0A1E3D] text-white text-xs font-bold hover:bg-[#133568] disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5 text-[#F2BA1D]" />
                {creating ? 'Joylanmoqda...' : 'Yordam so‘rovini joylash'}
              </button>
            </form>
          </div>

          {/* Mentor Badge & Top Mentors */}
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0A1E3D] flex items-center gap-2">
                <Award className="w-4 h-4 text-[#C69214]" />
                Faol maktab mentorlari
              </h3>
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                  myAcceptedMentorCount >= 1
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {myAcceptedMentorCount >= 1 ? '«Mentor» nishoni faol' : '0/1 tasdiqlangan'}
              </span>
            </div>

            {topMentors.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                Birinchi bo‘lib tengdoshingizga yordam bering va «Mentor» nishonini qo‘lga kiriting!
              </p>
            ) : (
              <div className="space-y-2">
                {topMentors.map((m, idx) => (
                  <div
                    key={m.mentorId}
                    className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-num font-extrabold text-[#C69214]">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">{m.mentorName}</p>
                        <p className="text-[11px] text-slate-500">{m.mentorClassName}</p>
                      </div>
                    </div>
                    <span className="font-mono-num font-bold text-[#0A1E3D] shrink-0">
                      {m.acceptedCount} ta (+{m.coins} Coin)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Requests Feed & Answers */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: `Barchasi (${requests.length})` },
                  {
                    id: 'open',
                    label: `Yordam kutilmoqda (${requests.filter((r) => r.status !== 'resolved').length})`,
                  },
                  {
                    id: 'resolved',
                    label: `Hal qilingan (${requests.filter((r) => r.status === 'resolved').length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterStatus(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    filterStatus === tab.id
                      ? 'bg-[#0A1E3D] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Mavzu yoki fan izlash..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
              />
            </div>
          </div>

          {filteredRequests.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
              <HelpCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              Tanlangan mezon bo‘yicha yordam so‘rovlari topilmadi.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRequests.map((req) => {
                const reqAnswers = answersByRequestId.get(req.id) || [];
                const isMine = req.requesterId === student.uid;
                const isResolved = req.status === 'resolved';

                return (
                  <div
                    key={req.id}
                    className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="px-2 py-0.5 rounded-md bg-[#0A1E3D] text-[#F2BA1D] font-bold">
                            {req.subject}
                          </span>
                          <span className="font-semibold text-slate-700">
                            {req.requesterName} ({req.requesterClassName})
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md font-bold ${
                              isResolved
                                ? 'bg-emerald-100 text-emerald-800'
                                : req.status === 'answered'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {isResolved
                              ? 'Hal qilindi'
                              : req.status === 'answered'
                                ? `${reqAnswers.length} ta javob`
                                : 'Javob kutilmoqda'}
                          </span>
                        </div>
                        <h4 className="text-base font-bold text-slate-900">{req.title}</h4>
                      </div>

                      {isMine && !isResolved && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await deleteMentorRequest(req);
                              onNotify('Savolingiz o‘chirildi.');
                            } catch (err) {
                              onNotify(formatFirestoreErrorUz(err, 'O‘chirishda xatolik.'));
                            }
                          }}
                          className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                          title="Savolni o‘chirish"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50 rounded-xl p-3.5 border border-slate-100">
                      {req.description}
                    </p>

                    {/* Existing Answers */}
                    {reqAnswers.length > 0 && (
                      <div className="space-y-2.5 pt-1">
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                          Mentorlar javoblari ({reqAnswers.length})
                        </p>
                        {reqAnswers.map((ans) => (
                          <div
                            key={ans.id}
                            className={`rounded-xl border p-3.5 space-y-2 ${
                              ans.isAccepted
                                ? 'bg-emerald-50/70 border-emerald-300'
                                : 'bg-white border-slate-200'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-[#0A1E3D]">
                                  {ans.mentorName}
                                </span>
                                <span className="text-slate-500">({ans.mentorClassName})</span>
                                {ans.isAccepted && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 text-white font-bold">
                                    <CheckCircle2 className="w-3 h-3" />
                                    Foydali yordam · +10 Coin
                                  </span>
                                )}
                              </div>

                              {isMine && !isResolved && !ans.isAccepted && (
                                <button
                                  type="button"
                                  disabled={busyKey === `acc_${ans.id}`}
                                  onClick={() => handleAcceptAnswer(req, ans)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A1E3D] hover:bg-[#133568] text-[#F2BA1D] text-xs font-bold disabled:opacity-50"
                                >
                                  <ThumbsUp className="w-3.5 h-3.5" />
                                  {busyKey === `acc_${ans.id}`
                                    ? 'Tasdiqlanmoqda...'
                                    : 'Foydali bo‘ldi (+10 Coin)'}
                                </button>
                              )}
                            </div>
                            <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                              {ans.content}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Answer Input for other students */}
                    {!isMine && !isResolved && (
                      <div className="pt-2 border-t border-slate-100 space-y-2">
                        <textarea
                          rows={2}
                          maxLength={2500}
                          value={answerDrafts[req.id] || ''}
                          onChange={(e) =>
                            setAnswerDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                          }
                          placeholder="Tengdoshingizga qadamma-qadam tushuntirish yozing (tasdiqlansa +10 IDUM Coin)..."
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                        />
                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={busyKey === `ans_${req.id}`}
                            onClick={() => handleSubmitAnswer(req)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-xs font-bold text-[#0A1E3D] disabled:opacity-50"
                          >
                            <Coins className="w-3.5 h-3.5 text-[#C69214]" />
                            {busyKey === `ans_${req.id}`
                              ? 'Yuborilmoqda...'
                              : 'Tushuntirish yuborish'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
