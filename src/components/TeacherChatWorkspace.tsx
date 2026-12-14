import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CornerUpLeft,
  MessageCircle,
  Search,
  Send,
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
} from '../services/schoolService';
import {
  ChatReadState,
  ClassChatMessage,
  HomeroomChatMessage,
  SchoolClass,
  StudentRoster,
  UserAccount,
} from '../types/school';

interface TeacherChatWorkspaceProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserAccount;
  homeroomClasses: SchoolClass[];
  students: StudentRoster[];
  homeroomMessages: HomeroomChatMessage[];
  classMessages: ClassChatMessage[];
  readStates: ChatReadState[];
  onFeedback: (type: 'success' | 'warning', text: string) => void;
  onOpenStudentProfile?: (studentUid: string) => void;
}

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

export const TeacherChatWorkspace: React.FC<TeacherChatWorkspaceProps> = ({
  isOpen,
  onClose,
  profile,
  homeroomClasses,
  students,
  homeroomMessages,
  classMessages,
  readStates,
  onFeedback,
  onOpenStudentProfile,
}) => {
  const [selectedClassId, setSelectedClassId] = useState<string>(
    () => homeroomClasses[0]?.id || ''
  );
  const [subTab, setSubTab] = useState<'students' | 'group'>('students');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [studentSearch, setStudentSearch] = useState('');

  const [privateInput, setPrivateInput] = useState('');
  const [privateReplyTo, setPrivateReplyTo] = useState<HomeroomChatMessage | null>(null);
  const [sendingPrivate, setSendingPrivate] = useState(false);

  const [groupInput, setGroupInput] = useState('');
  const [groupReplyTo, setGroupReplyTo] = useState<ClassChatMessage | null>(null);
  const [sendingGroup, setSendingGroup] = useState(false);

  const privateEndRef = useRef<HTMLDivElement | null>(null);
  const groupEndRef = useRef<HTMLDivElement | null>(null);
  const lastMarkedRef = useRef<Record<string, number>>({});

  useEffect(() => {
    if (homeroomClasses.length > 0 && !homeroomClasses.some((c) => c.id === selectedClassId)) {
      setSelectedClassId(homeroomClasses[0].id);
    }
  }, [homeroomClasses, selectedClassId]);

  const activeClass = useMemo(
    () => homeroomClasses.find((c) => c.id === selectedClassId) || homeroomClasses[0] || null,
    [homeroomClasses, selectedClassId]
  );

  const readStateMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const st of readStates) {
      map.set(st.channelKey, getMillis(st.lastReadAt) || getMillis(st.updatedAt));
    }
    return map;
  }, [readStates]);

  const classStudents = useMemo(() => {
    if (!activeClass) return [];
    return students.filter((s) => s.classId === activeClass.id);
  }, [students, activeClass]);

  const classHomeroomMessages = useMemo(() => {
    if (!activeClass) return [];
    return homeroomMessages.filter((m) => m.classId === activeClass.id);
  }, [homeroomMessages, activeClass]);

  const classGroupMessages = useMemo(() => {
    if (!activeClass) return [];
    return classMessages
      .filter((m) => m.classId === activeClass.id)
      .sort((a, b) => getMillis(a.createdAt) - getMillis(b.createdAt));
  }, [classMessages, activeClass]);

  const studentThreads = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return classStudents
      .map((student) => {
        const msgs = classHomeroomMessages
          .filter((m) => m.studentId === student.uid)
          .sort((a, b) => getMillis(a.createdAt) - getMillis(b.createdAt));
        const channelKey = activeClass
          ? `homeroom_${activeClass.id}_${student.uid}`.slice(0, 80)
          : '';
        const lastRead = channelKey ? readStateMap.get(channelKey) || 0 : 0;
        const unread = msgs.filter(
          (m) => m.senderId !== profile.uid && getMillis(m.createdAt) > lastRead
        ).length;
        const lastMsg = msgs[msgs.length - 1] || null;
        return {
          student,
          msgs,
          unread,
          lastMsg,
          lastActivity: lastMsg ? getMillis(lastMsg.createdAt) : 0,
        };
      })
      .filter((entry) => {
        if (!q) return true;
        return `${entry.student.lastName} ${entry.student.firstName}`.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        if (b.unread !== a.unread) return b.unread - a.unread;
        if (b.lastActivity !== a.lastActivity) return b.lastActivity - a.lastActivity;
        return `${a.student.lastName} ${a.student.firstName}`.localeCompare(
          `${b.student.lastName} ${b.student.firstName}`,
          'uz'
        );
      });
  }, [classStudents, classHomeroomMessages, activeClass, readStateMap, profile.uid, studentSearch]);

  const selectedThread = useMemo(
    () => studentThreads.find((t) => t.student.uid === selectedStudentId) || null,
    [studentThreads, selectedStudentId]
  );

  const totalPrivateUnread = useMemo(() => {
    if (!activeClass) return 0;
    const grouped = new Map<string, HomeroomChatMessage[]>();
    for (const m of classHomeroomMessages) {
      const arr = grouped.get(m.studentId) || [];
      arr.push(m);
      grouped.set(m.studentId, arr);
    }
    let count = 0;
    grouped.forEach((msgs, sid) => {
      const key = `homeroom_${activeClass.id}_${sid}`.slice(0, 80);
      const lastRead = readStateMap.get(key) || 0;
      count += msgs.filter((m) => m.senderId !== profile.uid && getMillis(m.createdAt) > lastRead).length;
    });
    return count;
  }, [activeClass, classHomeroomMessages, readStateMap, profile.uid]);

  const groupUnread = useMemo(() => {
    if (!activeClass) return 0;
    const key = `class_${activeClass.id}`.slice(0, 80);
    const lastRead = readStateMap.get(key) || 0;
    return classGroupMessages.filter(
      (m) => m.senderId !== profile.uid && getMillis(m.createdAt) > lastRead
    ).length;
  }, [activeClass, classGroupMessages, readStateMap, profile.uid]);

  // Escape & body scroll lock
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !activeClass) return;
    const now = Date.now();
    if (subTab === 'students' && selectedThread && selectedThread.unread > 0) {
      const key = `homeroom_${activeClass.id}_${selectedThread.student.uid}`.slice(0, 80);
      if ((lastMarkedRef.current[key] || 0) + 1200 < now) {
        lastMarkedRef.current[key] = now;
        markChatChannelRead({ userId: profile.uid, channelKey: key }).catch(() => {});
      }
    } else if (subTab === 'group' && groupUnread > 0) {
      const key = `class_${activeClass.id}`.slice(0, 80);
      if ((lastMarkedRef.current[key] || 0) + 1200 < now) {
        lastMarkedRef.current[key] = now;
        markChatChannelRead({ userId: profile.uid, channelKey: key }).catch(() => {});
      }
    }
  }, [isOpen, activeClass, subTab, selectedThread, groupUnread, profile.uid]);

  useEffect(() => {
    if (isOpen && subTab === 'students' && selectedThread) {
      privateEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [isOpen, subTab, selectedThread?.msgs.length, selectedStudentId]);

  useEffect(() => {
    if (isOpen && subTab === 'group') {
      groupEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [isOpen, subTab, classGroupMessages.length]);

  if (!isOpen) return null;

  const handleSendPrivate = async () => {
    const text = privateInput.trim();
    if (!text || !selectedThread || !activeClass || sendingPrivate) return;
    setSendingPrivate(true);
    try {
      await sendHomeroomChatMessage({
        sender: profile,
        classId: activeClass.id,
        className: activeClass.name,
        studentId: selectedThread.student.uid,
        studentName: `${selectedThread.student.firstName} ${selectedThread.student.lastName}`,
        teacherId: profile.uid,
        teacherName: `${profile.firstName} ${profile.lastName}`,
        text,
        replyTo: privateReplyTo
          ? {
              id: privateReplyTo.id,
              senderName: privateReplyTo.senderName,
              text: privateReplyTo.text,
            }
          : null,
      });
      setPrivateInput('');
      setPrivateReplyTo(null);
      const key = `homeroom_${activeClass.id}_${selectedThread.student.uid}`.slice(0, 80);
      markChatChannelRead({ userId: profile.uid, channelKey: key }).catch(() => {});
    } catch (err) {
      onFeedback('warning', formatFirestoreErrorUz(err, 'Xabar yuborishda xatolik yuz berdi.'));
    } finally {
      setSendingPrivate(false);
    }
  };

  const handleSendGroup = async () => {
    const text = groupInput.trim();
    if (!text || !activeClass || sendingGroup) return;
    setSendingGroup(true);
    try {
      await sendClassChatMessage({
        sender: profile,
        classId: activeClass.id,
        className: activeClass.name,
        text,
        replyTo: groupReplyTo
          ? {
              id: groupReplyTo.id,
              senderName: groupReplyTo.senderName,
              text: groupReplyTo.text,
            }
          : null,
      });
      setGroupInput('');
      setGroupReplyTo(null);
      const key = `class_${activeClass.id}`.slice(0, 80);
      markChatChannelRead({ userId: profile.uid, channelKey: key }).catch(() => {});
    } catch (err) {
      onFeedback('warning', formatFirestoreErrorUz(err, 'Xabar yuborishda xatolik yuz berdi.'));
    } finally {
      setSendingGroup(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Sinf rahbari chat paneli">
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1.5px] transition-opacity"
        onClick={onClose}
      />

      <aside className="relative z-10 w-full sm:w-[440px] max-w-full h-full bg-white shadow-2xl border-l border-slate-200/80 flex flex-col overflow-hidden sm:rounded-l-2xl">
        {/* Drawer Header */}
        <div className="shrink-0 bg-[#0A1E3D] text-white px-4 pt-3.5 pb-3 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#F2BA1D] text-[#0A1E3D] flex items-center justify-center shrink-0">
                <MessageCircle className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-white truncate leading-tight">
                  Sinf rahbari chati
                </h2>
                <p className="text-[11px] text-slate-300 truncate">
                  {activeClass ? `${activeClass.name} sinfi` : 'Sinf biriktirilmagan'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {homeroomClasses.length > 1 && activeClass && (
                <select
                  value={activeClass.id}
                  onChange={(e) => {
                    setSelectedClassId(e.target.value);
                    setSelectedStudentId('');
                  }}
                  className="px-2 py-1.5 rounded-lg bg-white/10 border border-white/15 text-[11px] font-bold text-[#F2BA1D]"
                >
                  {homeroomClasses.map((c) => (
                    <option key={c.id} value={c.id} className="text-slate-900">
                      {c.name}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Chatni yopish"
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {activeClass && (
            <div className="grid grid-cols-2 gap-1.5 bg-[#07162E] p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setSubTab('students')}
                className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap min-w-0 ${
                  subTab === 'students'
                    ? 'bg-[#F2BA1D] text-[#0A1E3D] shadow-xs'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">O‘quvchilar bilan</span>
                {totalPrivateUnread > 0 && (
                  <span
                    className={`font-mono-num text-[10px] font-extrabold px-1 rounded shrink-0 ${
                      subTab === 'students'
                        ? 'bg-[#0A1E3D] text-[#F2BA1D]'
                        : 'bg-[#F2BA1D] text-[#0A1E3D]'
                    }`}
                  >
                    {totalPrivateUnread}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSubTab('group')}
                className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap min-w-0 ${
                  subTab === 'group'
                    ? 'bg-[#F2BA1D] text-[#0A1E3D] shadow-xs'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{activeClass.name} sinf chati</span>
                {groupUnread > 0 && (
                  <span
                    className={`font-mono-num text-[10px] font-extrabold px-1 rounded shrink-0 ${
                      subTab === 'group'
                        ? 'bg-[#0A1E3D] text-[#F2BA1D]'
                        : 'bg-[#F2BA1D] text-[#0A1E3D]'
                    }`}
                  >
                    {groupUnread}
                  </span>
                )}
              </button>
            </div>
          )}
        </div>

        {homeroomClasses.length === 0 || !activeClass ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <MessageCircle className="w-10 h-10 text-slate-300 mb-3" />
            <p className="text-sm font-bold text-[#0A1E3D]">
              Sinf rahbari chati hozircha faol emas
            </p>
            <p className="text-xs text-slate-500 mt-1.5 max-w-xs leading-relaxed">
              Administrator sizni biror sinfga «Sinf rahbari» sifatida biriktirganida, shu sinf
              o‘quvchilari bilan chatlar avtomatik ochiladi.
            </p>
          </div>
        ) : subTab === 'students' ? (
          !selectedThread ? (
            /* Student list view inside drawer */
            <div className="flex-1 min-h-0 flex flex-col">
              <div className="shrink-0 p-3 border-b border-slate-200 bg-slate-50">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="O‘quvchini izlash..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-100">
                {studentThreads.length === 0 ? (
                  <p className="p-8 text-center text-xs text-slate-500">
                    Sinf ro‘yxatida mos o‘quvchi topilmadi.
                  </p>
                ) : (
                  studentThreads.map(({ student, unread, lastMsg }) => (
                    <button
                      key={student.uid}
                      type="button"
                      onClick={() => {
                        setSelectedStudentId(student.uid);
                        setPrivateReplyTo(null);
                      }}
                      className="w-full px-4 py-3 text-left hover:bg-slate-50 transition-colors flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0A1E3D] truncate">
                          {student.lastName} {student.firstName}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {lastMsg
                            ? `${lastMsg.senderId === profile.uid ? 'Siz: ' : ''}${lastMsg.text}`
                            : student.accountStatus === 'unregistered'
                              ? 'Akkaunt hali faollashmagan'
                              : 'Xabar yozish uchun bosing'}
                        </p>
                      </div>
                      {unread > 0 && (
                        <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded bg-[#0A1E3D] text-[#F2BA1D] shrink-0">
                          {unread}
                        </span>
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          ) : (
            /* Active 1-on-1 conversation inside drawer */
            <div className="flex-1 min-h-0 flex flex-col">
              <div className="shrink-0 px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStudentId('');
                      setPrivateReplyTo(null);
                    }}
                    className="p-1.5 rounded-lg hover:bg-slate-200/70 text-[#0A1E3D] shrink-0"
                    aria-label="Ro‘yxatga qaytish"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0A1E3D] truncate">
                      {selectedThread.student.lastName} {selectedThread.student.firstName}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {activeClass.name} · Shaxsiy yozishma
                    </p>
                  </div>
                </div>
                {onOpenStudentProfile && (
                  <button
                    type="button"
                    onClick={() => onOpenStudentProfile(selectedThread.student.uid)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-semibold text-[#0A1E3D] shrink-0"
                  >
                    Profil
                  </button>
                )}
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 space-y-2.5 bg-slate-50/70">
                {selectedThread.msgs.length === 0 ? (
                  <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center px-4">
                    <MessageCircle className="w-8 h-8 text-slate-300 mb-2" />
                    <p className="text-xs font-bold text-slate-700">
                      {selectedThread.student.firstName} bilan hali xabar almashilmagan
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1 max-w-[260px]">
                      Shaxsiy eslatma yoki javob yozib yuborishingiz mumkin.
                    </p>
                  </div>
                ) : (
                  selectedThread.msgs.map((msg) => {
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
                              onClick={() => setPrivateReplyTo(msg)}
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
                                    await deleteHomeroomChatMessage(msg);
                                  } catch (err) {
                                    onFeedback('warning', formatFirestoreErrorUz(err));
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
                <div ref={privateEndRef} />
              </div>

              <div className="shrink-0 p-3 bg-white border-t border-slate-200 space-y-2">
                {privateReplyTo && (
                  <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px]">
                    <div className="min-w-0">
                      <p className="font-bold text-[#0A1E3D] truncate">
                        Javob: {privateReplyTo.senderName}
                      </p>
                      <p className="text-slate-600 truncate">{privateReplyTo.text}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPrivateReplyTo(null)}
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
                    value={privateInput}
                    onChange={(e) => setPrivateInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendPrivate();
                      }
                    }}
                    placeholder="Shaxsiy xabar yozing..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 focus:border-[#0A1E3D] focus:outline-none text-sm text-slate-900 resize-none"
                  />
                  <button
                    type="button"
                    disabled={sendingPrivate || !privateInput.trim()}
                    onClick={handleSendPrivate}
                    className="h-11 px-3.5 rounded-xl bg-[#0A1E3D] hover:bg-[#122e5c] text-[#F2BA1D] text-xs font-extrabold disabled:opacity-45 inline-flex items-center gap-1.5 shrink-0"
                  >
                    <Send className="w-4 h-4" />
                    <span>Yuborish</span>
                  </button>
                </div>
              </div>
            </div>
          )
        ) : (
          /* Group class chat inside drawer */
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="shrink-0 px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0A1E3D] truncate">
                  {activeClass.name} sinfi umumiy chati
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  Sinf rahbari sifatida ulangansiz ·{' '}
                  <span className="font-mono-num">{classGroupMessages.length}</span> xabar
                </p>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 space-y-2.5 bg-slate-50/70">
              {classGroupMessages.length === 0 ? (
                <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center px-4">
                  <Users className="w-8 h-8 text-slate-300 mb-2" />
                  <p className="text-xs font-bold text-slate-700">
                    {activeClass.name} sinf chatida hali xabar yo‘q
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1 max-w-[260px]">
                    O‘quvchilarga umumiy xabar yozib qoldirishingiz mumkin.
                  </p>
                </div>
              ) : (
                classGroupMessages.map((msg) => {
                  const isMine = msg.senderId === profile.uid;
                  const isStaff = msg.senderRole === 'teacher' || msg.senderRole === 'admin';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 shadow-2xs ${
                          isMine
                            ? 'bg-[#0A1E3D] text-white rounded-br-xs'
                            : isStaff
                              ? 'bg-amber-50 border border-amber-300 text-slate-900 rounded-bl-xs'
                              : 'bg-white border border-slate-200 text-slate-900 rounded-bl-xs'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2.5 mb-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                if (!isMine && !isStaff && onOpenStudentProfile) {
                                  onOpenStudentProfile(msg.senderId);
                                }
                              }}
                              className={`text-[11px] font-bold truncate ${
                                isMine ? 'text-[#F2BA1D]' : 'text-[#0A1E3D] hover:underline'
                              }`}
                            >
                              {isMine ? 'Siz (Rahbar)' : msg.senderName}
                            </button>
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
                            onClick={() => setGroupReplyTo(msg)}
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
                                  onFeedback('warning', formatFirestoreErrorUz(err));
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
              <div ref={groupEndRef} />
            </div>

            <div className="shrink-0 p-3 bg-white border-t border-slate-200 space-y-2">
              {groupReplyTo && (
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px]">
                  <div className="min-w-0">
                    <p className="font-bold text-[#0A1E3D] truncate">
                      Javob: {groupReplyTo.senderName}
                    </p>
                    <p className="text-slate-600 truncate">{groupReplyTo.text}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setGroupReplyTo(null)}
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
                  value={groupInput}
                  onChange={(e) => setGroupInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendGroup();
                    }
                  }}
                  placeholder={`${activeClass.name} guruhiga yozing...`}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 focus:border-[#0A1E3D] focus:outline-none text-sm text-slate-900 resize-none"
                />
                <button
                  type="button"
                  disabled={sendingGroup || !groupInput.trim()}
                  onClick={handleSendGroup}
                  className="h-11 px-3.5 rounded-xl bg-[#0A1E3D] hover:bg-[#122e5c] text-[#F2BA1D] text-xs font-extrabold disabled:opacity-45 inline-flex items-center gap-1.5 shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span>Yuborish</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
