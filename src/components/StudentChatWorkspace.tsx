import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CornerUpLeft,
  Lock,
  MessageCircle,
  Send,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  deleteClassChatMessage,
  deleteHomeroomChatMessage,
  formatFirestoreErrorUz,
  markChatChannelRead,
  sendClassChatMessage,
  sendHomeroomChatMessage,
  submitTrustBoxMessage,
} from '../services/schoolService';
import {
  ChatReadState,
  ClassChatMessage,
  HomeroomChatMessage,
  SchoolClass,
  TrustBoxMessage,
  TrustBoxRecipient,
  UserAccount,
} from '../types/school';

interface StudentChatWorkspaceProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserAccount;
  schoolClass: SchoolClass | null;
  classMessages: ClassChatMessage[];
  homeroomMessages: HomeroomChatMessage[];
  trustMessages: TrustBoxMessage[];
  readStates: ChatReadState[];
  onFeedback: (msg: string) => void;
  onOpenTeacherProfile?: (teacherUid: string) => void;
  onOpenStudentProfile?: (studentUid: string) => void;
}

type ChatSubTab = 'homeroom' | 'class' | 'trust';

const getMillis = (ts?: { toMillis?: () => number }) => (ts?.toMillis ? ts.toMillis() : 0);

const formatChatTime = (ts?: { toMillis?: () => number }) => {
  const ms = getMillis(ts);
  if (!ms) return 'Hozir';
  const d = new Date(ms);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  return `${hh}:${mm} · ${dd}.${mo}`;
};

export const StudentChatWorkspace: React.FC<StudentChatWorkspaceProps> = ({
  isOpen,
  onClose,
  profile,
  schoolClass,
  classMessages,
  homeroomMessages,
  trustMessages,
  readStates,
  onFeedback,
  onOpenTeacherProfile,
  onOpenStudentProfile,
}) => {
  const classId = schoolClass?.id || profile.classId || '';
  const className = schoolClass?.name || profile.className || 'Sinf';
  const homeroomTeacherId = schoolClass?.homeroomTeacherId || '';
  const homeroomTeacherName = schoolClass?.homeroomTeacherName || 'Sinf rahbari biriktirilmagan';

  const homeroomChannelKey = classId ? `homeroom_${classId}_${profile.uid}`.slice(0, 80) : '';
  const classChannelKey = classId ? `class_${classId}`.slice(0, 80) : '';
  const trustChannelKey = `trust_${profile.uid}`.slice(0, 80);

  const readStateMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const st of readStates) {
      map.set(st.channelKey, getMillis(st.lastReadAt) || getMillis(st.updatedAt));
    }
    return map;
  }, [readStates]);

  const activeHomeroomMessages = useMemo(() => {
    if (!homeroomTeacherId) return [];
    return homeroomMessages
      .filter((m) => m.teacherId === homeroomTeacherId && (!classId || m.classId === classId))
      .sort((a, b) => getMillis(a.createdAt) - getMillis(b.createdAt));
  }, [homeroomMessages, homeroomTeacherId, classId]);

  const sortedClassMessages = useMemo(
    () => [...classMessages].sort((a, b) => getMillis(a.createdAt) - getMillis(b.createdAt)),
    [classMessages]
  );

  const homeroomUnread = useMemo(() => {
    if (!homeroomChannelKey) return 0;
    const lastRead = readStateMap.get(homeroomChannelKey) || 0;
    return activeHomeroomMessages.filter(
      (m) => m.senderId !== profile.uid && getMillis(m.createdAt) > lastRead
    ).length;
  }, [activeHomeroomMessages, homeroomChannelKey, profile.uid, readStateMap]);

  const classUnread = useMemo(() => {
    if (!classChannelKey) return 0;
    const lastRead = readStateMap.get(classChannelKey) || 0;
    return sortedClassMessages.filter(
      (m) => m.senderId !== profile.uid && getMillis(m.createdAt) > lastRead
    ).length;
  }, [sortedClassMessages, classChannelKey, profile.uid, readStateMap]);

  const trustUnread = useMemo(() => {
    const lastRead = readStateMap.get(trustChannelKey) || 0;
    return trustMessages.filter(
      (m) => Boolean(m.replyText?.trim()) && getMillis(m.updatedAt) > lastRead
    ).length;
  }, [trustMessages, trustChannelKey, readStateMap]);

  const [subTab, setSubTab] = useState<ChatSubTab>('homeroom');
  const [trustView, setTrustView] = useState<'form' | 'history'>('form');

  // Homeroom 1-on-1 composer state
  const [homeroomInput, setHomeroomInput] = useState('');
  const [homeroomReplyTo, setHomeroomReplyTo] = useState<HomeroomChatMessage | null>(null);
  const [sendingHomeroom, setSendingHomeroom] = useState(false);

  // Class group composer state
  const [classInput, setClassInput] = useState('');
  const [classReplyTo, setClassReplyTo] = useState<ClassChatMessage | null>(null);
  const [sendingClass, setSendingClass] = useState(false);

  // Trust Box form state
  const [trustAnonymous, setTrustAnonymous] = useState(true);
  const [trustRecipient, setTrustRecipient] = useState<TrustBoxRecipient>('psychologist');
  const [trustCategory, setTrustCategory] = useState('Bulling / Tazyiq');
  const [trustSubject, setTrustSubject] = useState('');
  const [trustMessage, setTrustMessage] = useState('');
  const [submittingTrust, setSubmittingTrust] = useState(false);

  const homeroomEndRef = useRef<HTMLDivElement | null>(null);
  const classEndRef = useRef<HTMLDivElement | null>(null);
  const lastMarkedRef = useRef<Record<string, number>>({});

  // Jump to unread tab when drawer opens
  useEffect(() => {
    if (!isOpen) return;
    if (homeroomUnread > 0) {
      setSubTab('homeroom');
    } else if (classUnread > 0) {
      setSubTab('class');
    } else if (trustUnread > 0) {
      setSubTab('trust');
      setTrustView('history');
    }
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Escape key & body scroll lock while drawer is open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Mark currently active channel read ONLY when drawer is open and unread > 0
  useEffect(() => {
    if (!isOpen) return;
    const now = Date.now();
    if (subTab === 'homeroom' && homeroomUnread > 0 && homeroomChannelKey) {
      if ((lastMarkedRef.current[homeroomChannelKey] || 0) + 1200 < now) {
        lastMarkedRef.current[homeroomChannelKey] = now;
        markChatChannelRead({ userId: profile.uid, channelKey: homeroomChannelKey }).catch(() => {});
      }
    } else if (subTab === 'class' && classUnread > 0 && classChannelKey) {
      if ((lastMarkedRef.current[classChannelKey] || 0) + 1200 < now) {
        lastMarkedRef.current[classChannelKey] = now;
        markChatChannelRead({ userId: profile.uid, channelKey: classChannelKey }).catch(() => {});
      }
    } else if (subTab === 'trust' && trustUnread > 0 && trustChannelKey) {
      if ((lastMarkedRef.current[trustChannelKey] || 0) + 1200 < now) {
        lastMarkedRef.current[trustChannelKey] = now;
        markChatChannelRead({ userId: profile.uid, channelKey: trustChannelKey }).catch(() => {});
      }
    }
  }, [
    isOpen,
    subTab,
    homeroomUnread,
    classUnread,
    trustUnread,
    homeroomChannelKey,
    classChannelKey,
    trustChannelKey,
    profile.uid,
  ]);

  useEffect(() => {
    if (isOpen && subTab === 'homeroom') {
      homeroomEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [isOpen, subTab, activeHomeroomMessages.length]);

  useEffect(() => {
    if (isOpen && subTab === 'class') {
      classEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [isOpen, subTab, sortedClassMessages.length]);

  if (!isOpen) return null;

  const handleSendHomeroom = async () => {
    const text = homeroomInput.trim();
    if (!text || !classId || !homeroomTeacherId || sendingHomeroom) return;
    setSendingHomeroom(true);
    try {
      await sendHomeroomChatMessage({
        sender: profile,
        classId,
        className,
        studentId: profile.uid,
        studentName: `${profile.firstName} ${profile.lastName}`,
        teacherId: homeroomTeacherId,
        teacherName: homeroomTeacherName,
        text,
        replyTo: homeroomReplyTo
          ? {
              id: homeroomReplyTo.id,
              senderName: homeroomReplyTo.senderName,
              text: homeroomReplyTo.text,
            }
          : null,
      });
      setHomeroomInput('');
      setHomeroomReplyTo(null);
      if (homeroomChannelKey) {
        markChatChannelRead({ userId: profile.uid, channelKey: homeroomChannelKey }).catch(() => {});
      }
    } catch (err) {
      onFeedback(formatFirestoreErrorUz(err, 'Xabar yuborishda xatolik yuz berdi.'));
    } finally {
      setSendingHomeroom(false);
    }
  };

  const handleSendClass = async () => {
    const text = classInput.trim();
    if (!text || !classId || sendingClass) return;
    setSendingClass(true);
    try {
      await sendClassChatMessage({
        sender: profile,
        classId,
        className,
        text,
        replyTo: classReplyTo
          ? {
              id: classReplyTo.id,
              senderName: classReplyTo.senderName,
              text: classReplyTo.text,
            }
          : null,
      });
      setClassInput('');
      setClassReplyTo(null);
      if (classChannelKey) {
        markChatChannelRead({ userId: profile.uid, channelKey: classChannelKey }).catch(() => {});
      }
    } catch (err) {
      onFeedback(formatFirestoreErrorUz(err, 'Xabar yuborishda xatolik yuz berdi.'));
    } finally {
      setSendingClass(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Chat paneli">
      {/* Dimmed background overlay — click outside to close */}
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1.5px] transition-opacity"
        onClick={onClose}
      />

      {/* Right Slide-Over Compact Drawer (mobile near-full-screen, desktop 430px) */}
      <aside className="relative z-10 w-full sm:w-[430px] max-w-full h-full bg-white shadow-2xl border-l border-slate-200/80 flex flex-col overflow-hidden sm:rounded-l-2xl">
        {/* Drawer Header + 3 Compact Tabs */}
        <div className="shrink-0 bg-[#0A1E3D] text-white px-4 pt-3.5 pb-3 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#F2BA1D] text-[#0A1E3D] flex items-center justify-center shrink-0">
                <MessageCircle className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-white truncate leading-tight">
                  131-IDUM Chat
                </h2>
                <p className="text-[11px] text-slate-300 truncate">{className} · Tezkor aloqa</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Chatni yopish"
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 3 Compact Non-overlapping Tabs */}
          <div className="grid grid-cols-3 gap-1.5 bg-[#07162E] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setSubTab('homeroom')}
              className={`flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap min-w-0 ${
                subTab === 'homeroom'
                  ? 'bg-[#F2BA1D] text-[#0A1E3D] shadow-xs'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Sinf rahbari</span>
              {homeroomUnread > 0 && (
                <span
                  className={`font-mono-num text-[10px] font-extrabold px-1 rounded shrink-0 ${
                    subTab === 'homeroom'
                      ? 'bg-[#0A1E3D] text-[#F2BA1D]'
                      : 'bg-[#F2BA1D] text-[#0A1E3D]'
                  }`}
                >
                  {homeroomUnread}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSubTab('class')}
              className={`flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap min-w-0 ${
                subTab === 'class'
                  ? 'bg-[#F2BA1D] text-[#0A1E3D] shadow-xs'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Sinf chati</span>
              {classUnread > 0 && (
                <span
                  className={`font-mono-num text-[10px] font-extrabold px-1 rounded shrink-0 ${
                    subTab === 'class'
                      ? 'bg-[#0A1E3D] text-[#F2BA1D]'
                      : 'bg-[#F2BA1D] text-[#0A1E3D]'
                  }`}
                >
                  {classUnread}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSubTab('trust')}
              className={`flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap min-w-0 ${
                subTab === 'trust'
                  ? 'bg-[#F2BA1D] text-[#0A1E3D] shadow-xs'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Ishonch qutisi</span>
              {trustUnread > 0 && (
                <span
                  className={`font-mono-num text-[10px] font-extrabold px-1 rounded shrink-0 ${
                    subTab === 'trust'
                      ? 'bg-[#0A1E3D] text-[#F2BA1D]'
                      : 'bg-[#F2BA1D] text-[#0A1E3D]'
                  }`}
                >
                  {trustUnread}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* ============================================================ */}
        {/* 1. SINF RAHBARI BILAN CHAT                                   */}
        {/* ============================================================ */}
        {subTab === 'homeroom' && (
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="shrink-0 px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0A1E3D] truncate">
                  {homeroomTeacherId ? homeroomTeacherName : 'Sinf rahbari belgilanmagan'}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  Shaxsiy yozishma · {className}
                </p>
              </div>
              {homeroomTeacherId && onOpenTeacherProfile && (
                <button
                  type="button"
                  onClick={() => onOpenTeacherProfile(homeroomTeacherId)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-semibold text-[#0A1E3D] shrink-0"
                >
                  Profil
                </button>
              )}
            </div>

            {!classId || !homeroomTeacherId ? (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
                <UserCheck className="w-9 h-9 text-slate-300 mb-2.5" />
                <p className="text-sm font-bold text-[#0A1E3D]">
                  Sinf rahbari hali biriktirilmagan
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed">
                  Administrator {className} sinfiga rahbar biriktirgach, shu yerda bevosita
                  yozishishingiz mumkin.
                </p>
              </div>
            ) : (
              <>
                <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 space-y-2.5 bg-slate-50/70">
                  {activeHomeroomMessages.length === 0 ? (
                    <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center px-4">
                      <MessageCircle className="w-8 h-8 text-slate-300 mb-2" />
                      <p className="text-xs font-bold text-slate-700">
                        Sinf rahbari bilan hali yozishma yo‘q
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1 max-w-[260px]">
                        {homeroomTeacherName}ga savol yoki murojaatingizni yozing.
                      </p>
                    </div>
                  ) : (
                    activeHomeroomMessages.map((msg) => {
                      const isMine = msg.senderId === profile.uid;
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 shadow-2xs ${
                              isMine
                                ? 'bg-[#0A1E3D] text-white rounded-br-xs'
                                : 'bg-white border border-slate-200 text-slate-900 rounded-bl-xs'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2.5 mb-1">
                              <span
                                className={`text-[11px] font-bold truncate ${
                                  isMine ? 'text-[#F2BA1D]' : 'text-[#0A1E3D]'
                                }`}
                              >
                                {isMine ? 'Siz' : msg.senderName}
                              </span>
                              <span
                                className={`font-mono-num text-[10px] shrink-0 ${
                                  isMine ? 'text-slate-300' : 'text-slate-400'
                                }`}
                              >
                                {formatChatTime(msg.createdAt)}
                              </span>
                            </div>

                            {msg.replyToPreview && (
                              <div
                                className={`mb-1.5 px-2.5 py-1.5 rounded-lg text-[11px] border ${
                                  isMine
                                    ? 'bg-white/10 border-white/15 text-slate-200'
                                    : 'bg-slate-50 border-slate-200 text-slate-600'
                                }`}
                              >
                                <p className="font-bold truncate">{msg.replyToSenderName}</p>
                                <p className="truncate">{msg.replyToPreview}</p>
                              </div>
                            )}

                            <p className="text-[13px] whitespace-pre-wrap break-words leading-relaxed">
                              {msg.text}
                            </p>

                            <div className="mt-1.5 flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setHomeroomReplyTo(msg)}
                                className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                                  isMine
                                    ? 'text-slate-300 hover:text-[#F2BA1D]'
                                    : 'text-slate-400 hover:text-[#0A1E3D]'
                                }`}
                              >
                                <CornerUpLeft className="w-3 h-3" />
                                Javob
                              </button>
                              {isMine && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await deleteHomeroomChatMessage(msg);
                                    } catch (err) {
                                      onFeedback(formatFirestoreErrorUz(err));
                                    }
                                  }}
                                  title="Xabarni o‘chirish"
                                  className="inline-flex items-center text-[10px] font-semibold text-slate-300 hover:text-red-300"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={homeroomEndRef} />
                </div>

                {/* Pinned Bottom Composer */}
                <div className="shrink-0 p-3 bg-white border-t border-slate-200 space-y-2">
                  {homeroomReplyTo && (
                    <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px]">
                      <div className="min-w-0">
                        <p className="font-bold text-[#0A1E3D] truncate">
                          Javob: {homeroomReplyTo.senderName}
                        </p>
                        <p className="text-slate-600 truncate">{homeroomReplyTo.text}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setHomeroomReplyTo(null)}
                        className="p-1 rounded-lg text-slate-500 hover:text-slate-800 shrink-0"
                        aria-label="Bekor qilish"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <div className="flex items-end gap-2">
                    <textarea
                      rows={2}
                      maxLength={1500}
                      value={homeroomInput}
                      onChange={(e) => setHomeroomInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendHomeroom();
                        }
                      }}
                      placeholder="Xabar yozing..."
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 focus:border-[#0A1E3D] focus:outline-none text-sm text-slate-900 resize-none"
                    />
                    <button
                      type="button"
                      disabled={sendingHomeroom || !homeroomInput.trim()}
                      onClick={handleSendHomeroom}
                      aria-label="Yuborish"
                      className="h-11 px-3.5 rounded-xl bg-[#0A1E3D] hover:bg-[#122e5c] text-[#F2BA1D] text-xs font-extrabold disabled:opacity-45 inline-flex items-center gap-1.5 shrink-0"
                    >
                      <Send className="w-4 h-4" />
                      <span>Yuborish</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* 2. SINF CHATI (CLASS GROUP)                                  */}
        {/* ============================================================ */}
        {subTab === 'class' && (
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="shrink-0 px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0A1E3D] truncate">
                  {className} sinfi umumiy guruhi
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  Sinfdoshlar va sinf rahbari ·{' '}
                  <span className="font-mono-num">{sortedClassMessages.length}</span> xabar
                </p>
              </div>
            </div>

            {!classId ? (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
                <Users className="w-9 h-9 text-slate-300 mb-2.5" />
                <p className="text-sm font-bold text-[#0A1E3D]">Sinfingiz biriktirilmagan</p>
                <p className="text-xs text-slate-500 mt-1">
                  Sinf chatidan foydalanish uchun hisobingiz sinfga biriktirilgan bo‘lishi kerak.
                </p>
              </div>
            ) : (
              <>
                <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 space-y-2.5 bg-slate-50/70">
                  {sortedClassMessages.length === 0 ? (
                    <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center px-4">
                      <Users className="w-8 h-8 text-slate-300 mb-2" />
                      <p className="text-xs font-bold text-slate-700">
                        {className} sinf chatida hali xabarlar yo‘q
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1 max-w-[260px]">
                        Sinfdoshlaringiz va sinf rahbari bilan muloqotni boshlang.
                      </p>
                    </div>
                  ) : (
                    sortedClassMessages.map((msg) => {
                      const isMine = msg.senderId === profile.uid;
                      const isTeacherMsg = msg.senderRole === 'teacher' || msg.senderRole === 'admin';
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 shadow-2xs ${
                              isMine
                                ? 'bg-[#0A1E3D] text-white rounded-br-xs'
                                : isTeacherMsg
                                  ? 'bg-amber-50 border border-amber-300 text-slate-900 rounded-bl-xs'
                                  : 'bg-white border border-slate-200 text-slate-900 rounded-bl-xs'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2.5 mb-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isMine) return;
                                    if (isTeacherMsg) {
                                      onOpenTeacherProfile?.(msg.senderId);
                                    } else {
                                      onOpenStudentProfile?.(msg.senderId);
                                    }
                                  }}
                                  className={`text-[11px] font-bold truncate ${
                                    isMine
                                      ? 'text-[#F2BA1D]'
                                      : 'text-[#0A1E3D] hover:underline'
                                  }`}
                                >
                                  {isMine ? 'Siz' : msg.senderName}
                                </button>
                                {isTeacherMsg && (
                                  <span className="text-[10px] font-extrabold text-[#0A1E3D] bg-[#F2BA1D]/40 px-1.5 py-0.5 rounded shrink-0">
                                    {msg.senderRole === 'admin' ? 'Admin' : 'Rahbar'}
                                  </span>
                                )}
                              </div>
                              <span
                                className={`font-mono-num text-[10px] shrink-0 ${
                                  isMine ? 'text-slate-300' : 'text-slate-400'
                                }`}
                              >
                                {formatChatTime(msg.createdAt)}
                              </span>
                            </div>

                            {msg.replyToPreview && (
                              <div
                                className={`mb-1.5 px-2.5 py-1.5 rounded-lg text-[11px] border ${
                                  isMine
                                    ? 'bg-white/10 border-white/15 text-slate-200'
                                    : 'bg-slate-50 border-slate-200 text-slate-600'
                                }`}
                              >
                                <p className="font-bold truncate">{msg.replyToSenderName}</p>
                                <p className="truncate">{msg.replyToPreview}</p>
                              </div>
                            )}

                            <p className="text-[13px] whitespace-pre-wrap break-words leading-relaxed">
                              {msg.text}
                            </p>

                            <div className="mt-1.5 flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setClassReplyTo(msg)}
                                className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                                  isMine
                                    ? 'text-slate-300 hover:text-[#F2BA1D]'
                                    : 'text-slate-500 hover:text-[#0A1E3D]'
                                }`}
                              >
                                <CornerUpLeft className="w-3 h-3" />
                                Javob
                              </button>
                              {isMine && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await deleteClassChatMessage(msg);
                                    } catch (err) {
                                      onFeedback(formatFirestoreErrorUz(err));
                                    }
                                  }}
                                  title="Xabarni o‘chirish"
                                  className="inline-flex items-center text-[10px] font-semibold text-slate-300 hover:text-red-300"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={classEndRef} />
                </div>

                {/* Pinned Bottom Composer */}
                <div className="shrink-0 p-3 bg-white border-t border-slate-200 space-y-2">
                  {classReplyTo && (
                    <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px]">
                      <div className="min-w-0">
                        <p className="font-bold text-[#0A1E3D] truncate">
                          Javob: {classReplyTo.senderName}
                        </p>
                        <p className="text-slate-600 truncate">{classReplyTo.text}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setClassReplyTo(null)}
                        className="p-1 rounded-lg text-slate-500 hover:text-slate-800 shrink-0"
                        aria-label="Bekor qilish"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <div className="flex items-end gap-2">
                    <textarea
                      rows={2}
                      maxLength={1500}
                      value={classInput}
                      onChange={(e) => setClassInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendClass();
                        }
                      }}
                      placeholder={`${className} guruhiga yozing...`}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 focus:border-[#0A1E3D] focus:outline-none text-sm text-slate-900 resize-none"
                    />
                    <button
                      type="button"
                      disabled={sendingClass || !classInput.trim()}
                      onClick={handleSendClass}
                      aria-label="Yuborish"
                      className="h-11 px-3.5 rounded-xl bg-[#0A1E3D] hover:bg-[#122e5c] text-[#F2BA1D] text-xs font-extrabold disabled:opacity-45 inline-flex items-center gap-1.5 shrink-0"
                    >
                      <Send className="w-4 h-4" />
                      <span>Yuborish</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* 3. ISHONCH QUTISI (MAXFIY MUROJAATLAR)                       */}
        {/* ============================================================ */}
        {subTab === 'trust' && (
          <div className="flex-1 min-h-0 flex flex-col bg-slate-50/70">
            {/* Compact sub-bar */}
            <div className="shrink-0 px-4 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 min-w-0">
                <Lock className="w-3.5 h-3.5 text-[#C69214] shrink-0" />
                <span className="truncate">Faqat mas’ul xodimga ko‘rinadi</span>
              </div>
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg shrink-0">
                <button
                  type="button"
                  onClick={() => setTrustView('form')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                    trustView === 'form'
                      ? 'bg-[#0A1E3D] text-[#F2BA1D]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Yangi
                </button>
                <button
                  type="button"
                  onClick={() => setTrustView('history')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                    trustView === 'history'
                      ? 'bg-[#0A1E3D] text-[#F2BA1D]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tarix (<span className="font-mono-num">{trustMessages.length}</span>)
                </button>
              </div>
            </div>

            {trustView === 'form' ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSubmittingTrust(true);
                  try {
                    await submitTrustBoxMessage({
                      student: profile,
                      isAnonymous: trustAnonymous,
                      recipientRole: trustRecipient,
                      category: trustCategory,
                      subject: trustSubject,
                      message: trustMessage,
                    });
                    setTrustSubject('');
                    setTrustMessage('');
                    setTrustView('history');
                    onFeedback(
                      'Murojaatingiz maxfiy tarzda yuborildi. Holatini shu bo‘limda kuzatishingiz mumkin.'
                    );
                  } catch (err) {
                    onFeedback(formatFirestoreErrorUz(err));
                  } finally {
                    setSubmittingTrust(false);
                  }
                }}
                className="flex-1 min-h-0 flex flex-col"
              >
                <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
                  <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-slate-200 cursor-pointer">
                    <div>
                      <p className="text-xs font-bold text-[#0A1E3D]">Anonim tarzda yuborish</p>
                      <p className="text-[11px] text-slate-500">
                        Ism-familiyangiz va sinfingiz yashiriladi
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={trustAnonymous}
                      onChange={(e) => setTrustAnonymous(e.target.checked)}
                      className="w-4 h-4 accent-[#0A1E3D]"
                    />
                  </label>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mas’ul xodim
                    </label>
                    <select
                      value={trustRecipient}
                      onChange={(e) => setTrustRecipient(e.target.value as TrustBoxRecipient)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 bg-white"
                    >
                      <option value="psychologist">Maktab psixologi</option>
                      <option value="director">Maktab direktori</option>
                      <option value="inspector">Profilaktika inspektori</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Murojaat yo‘nalishi
                    </label>
                    <select
                      value={trustCategory}
                      onChange={(e) => setTrustCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 bg-white"
                    >
                      <option value="Bulling / Tazyiq">Bulling / Bezorilik holati</option>
                      <option value="Tushkunlik / Psixologik yordam">
                        Tushkunlik / Psixologik maslahat
                      </option>
                      <option value="O‘quv jarayonidagi muammo">O‘quv jarayonidagi muammo</option>
                      <option value="Taklif va tashabbus">Maktab uchun taklif</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Mavzu</label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={160}
                      value={trustSubject}
                      onChange={(e) => setTrustSubject(e.target.value)}
                      placeholder="Qisqacha sarlavha..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Murojaat matni
                    </label>
                    <textarea
                      rows={4}
                      required
                      minLength={5}
                      maxLength={2000}
                      value={trustMessage}
                      onChange={(e) => setTrustMessage(e.target.value)}
                      placeholder="Muammo yoki taklifingizni batafsil yozing..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 bg-white resize-none"
                    />
                  </div>
                </div>

                {/* Pinned Bottom Submit */}
                <div className="shrink-0 p-3 bg-white border-t border-slate-200">
                  <button
                    type="submit"
                    disabled={submittingTrust}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#0A1E3D] hover:bg-[#122e5c] text-[#F2BA1D] text-xs sm:text-sm font-extrabold disabled:opacity-50 inline-flex items-center justify-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    {submittingTrust ? 'Yuborilmoqda...' : 'Maxfiy murojaat yuborish'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2.5">
                {trustMessages.length === 0 ? (
                  <div className="py-12 px-4 text-center space-y-3">
                    <ShieldCheck className="w-9 h-9 text-slate-300 mx-auto" />
                    <p className="text-xs text-slate-500">
                      Hali Ishonch qutisiga murojaat yubormagansiz.
                    </p>
                    <button
                      type="button"
                      onClick={() => setTrustView('form')}
                      className="px-4 py-2 rounded-xl bg-[#0A1E3D] text-[#F2BA1D] text-xs font-bold"
                    >
                      Murojaat yozish
                    </button>
                  </div>
                ) : (
                  trustMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className="rounded-xl border border-slate-200 p-3.5 space-y-2 bg-white shadow-2xs"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-[#0A1E3D] truncate">
                          {msg.recipientRole === 'psychologist'
                            ? 'Maktab psixologi'
                            : msg.recipientRole === 'director'
                              ? 'Maktab direktori'
                              : 'Profilaktika inspektori'}
                        </span>
                        <span
                          className={`font-bold px-2 py-0.5 rounded-md shrink-0 ${
                            msg.status === 'resolved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : msg.status === 'in_review'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {msg.status === 'resolved'
                            ? 'Javob berildi'
                            : msg.status === 'in_review'
                              ? 'Ko‘rib chiqilmoqda'
                              : 'Yuborildi'}
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-500">
                        {msg.category}
                        {msg.isAnonymous ? ' · Anonim' : ''}
                      </div>

                      <h4 className="text-xs font-bold text-slate-900">{msg.subject}</h4>
                      <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                        {msg.message}
                      </p>

                      {msg.replyText && (
                        <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-slate-800 space-y-0.5">
                          <p className="font-bold text-emerald-800 text-[11px]">
                            {msg.repliedByName || 'Mas’ul xodim'} javobi:
                          </p>
                          <p className="whitespace-pre-line leading-relaxed">{msg.replyText}</p>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
};
