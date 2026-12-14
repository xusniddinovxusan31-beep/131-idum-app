import React, { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import {
  Bell,
  CalendarX2,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  History,
  Lock,
  MessageSquareHeart,
  Search,
  Send,
  ShieldAlert,
  User as UserIcon,
  UserCheck,
  X,
} from 'lucide-react';
import { Layout, NavItem } from '../../components/Layout';
import { ProfilePanel } from '../../components/ProfilePanel';
import {
  ProfileLookupTarget,
  UserProfileModal,
  toOwnViewableProfile,
} from '../../components/UserProfileModal';
import { OperationType, db, handleFirestoreError } from '../../firebase/config';
import {
  formatFirestoreErrorUz,
  markNotificationRead,
  recordInspectorAction,
  replyTrustBoxMessage,
  signOutAccount,
} from '../../services/schoolService';
import {
  AttendanceRecord,
  InspectorAction,
  InspectorCase,
  NotificationItem,
  TrustBoxMessage,
  TrustBoxStatus,
  UserAccount,
} from '../../types/school';

interface InspectorPortalProps {
  profile: UserAccount;
}

const getMillis = (ts?: { toMillis?: () => number }) => (ts?.toMillis ? ts.toMillis() : 0);

const ACTION_TYPES = [
  'O‘quvchi bilan profilaktik suhbat o‘tkazildi',
  'Ota-ona (vasiy) bilan uchrashuv va ogohlantirish',
  'Sinf rahbari va psixolog bilan hamkorlik choralari',
  'Nazoratga olindi va muntazam monitoring belgilandi',
  'Profilaktik holat yopildi (ijobiy natija)',
];

export const InspectorPortal: React.FC<InspectorPortalProps> = ({ profile }) => {
  const [activeTab, setActiveTab] = useState('notifications');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [cases, setCases] = useState<InspectorCase[]>([]);
  const [actions, setActions] = useState<InspectorAction[]>([]);
  const [unexcusedAbsences, setUnexcusedAbsences] = useState<AttendanceRecord[]>([]);
  const [trustBoxMessages, setTrustBoxMessages] = useState<TrustBoxMessage[]>([]);

  const [caseSearch, setCaseSearch] = useState('');
  const [caseStatusFilter, setCaseStatusFilter] = useState<'all' | 'forwarded_to_inspector' | 'in_progress' | 'closed'>('all');
  const [absenceSearch, setAbsenceSearch] = useState('');
  const [absenceClassFilter, setAbsenceClassFilter] = useState('all');

  // Trust box reply state
  const [trustReplyDraft, setTrustReplyDraft] = useState<Record<string, string>>({});
  const [trustStatusDraft, setTrustStatusDraft] = useState<Record<string, TrustBoxStatus>>({});
  const [trustBusyId, setTrustBusyId] = useState<string | null>(null);

  // Action modal
  const [activeCaseForAction, setActiveCaseForAction] = useState<InspectorCase | null>(null);
  const [actionType, setActionType] = useState(ACTION_TYPES[0]);
  const [actionNotes, setActionNotes] = useState('');
  const [nextStatus, setNextStatus] = useState<'in_progress' | 'closed'>('in_progress');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [profileLookup, setProfileLookup] = useState<ProfileLookupTarget | null>(null);

  useEffect(() => {
    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(
        query(collection(db, 'notifications'), where('recipientId', '==', profile.uid)),
        (snap) => {
          setNotifications(
            snap.docs
              .map((d) => d.data() as NotificationItem)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
      )
    );

    unsubs.push(
      onSnapshot(
        query(
          collection(db, 'inspector_cases'),
          where('inspectorUid', '==', profile.uid),
          where('status', 'in', ['forwarded_to_inspector', 'in_progress', 'closed'])
        ),
        (snap) => {
          const allowed = snap.docs
            .map((d) => d.data() as InspectorCase)
            .filter((c) => ['forwarded_to_inspector', 'in_progress', 'closed'].includes(c.status))
            .sort((a, b) => getMillis(b.updatedAt || b.createdAt) - getMillis(a.updatedAt || a.createdAt));
          setCases(allowed);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'inspector_cases')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'inspector_actions'), where('inspectorUid', '==', profile.uid)),
        (snap) => {
          setActions(
            snap.docs
              .map((d) => d.data() as InspectorAction)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'inspector_actions')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'attendance'), where('status', '==', 'absent')),
        (snap) => {
          setUnexcusedAbsences(
            snap.docs
              .map((d) => d.data() as AttendanceRecord)
              .sort((a, b) => b.date.localeCompare(a.date) || getMillis(b.updatedAt) - getMillis(a.updatedAt))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'attendance')
      )
    );

    unsubs.push(
      onSnapshot(
        query(
          collection(db, 'trust_box_messages'),
          where('recipientRole', 'in', ['inspector', 'psychologist'])
        ),
        (snap) => {
          setTrustBoxMessages(
            snap.docs
              .map((d) => d.data() as TrustBoxMessage)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'trust_box_messages')
      )
    );

    return () => unsubs.forEach((u) => u());
  }, [profile.uid]);

  const unreadNotifs = useMemo(() => notifications.filter((n) => !n.isRead), [notifications]);
  const newTrustMessagesCount = useMemo(
    () => trustBoxMessages.filter((m) => m.status === 'new').length,
    [trustBoxMessages]
  );
  const openCasesCount = useMemo(
    () => cases.filter((c) => c.status !== 'closed').length,
    [cases]
  );

  // Strictly scoped list of students whose cases were officially verified & forwarded to this inspector
  const authorizedStudents = useMemo(() => {
    const map = new Map<
      string,
      {
        studentId: string;
        studentName: string;
        className: string;
        redFlagCount: number;
        latestOfficialNote: string;
        latestStatus: InspectorCase['status'];
        caseCount: number;
      }
    >();

    for (const c of cases) {
      const existing = map.get(c.studentId);
      if (!existing) {
        map.set(c.studentId, {
          studentId: c.studentId,
          studentName: c.studentName,
          className: c.className,
          redFlagCount: c.redFlagCount,
          latestOfficialNote: c.officialNote || c.triggerReason,
          latestStatus: c.status,
          caseCount: 1,
        });
      } else {
        existing.caseCount += 1;
        if (c.redFlagCount > existing.redFlagCount) existing.redFlagCount = c.redFlagCount;
      }
    }
    return Array.from(map.values());
  }, [cases]);

  const filteredCases = useMemo(() => {
    const q = caseSearch.trim().toLowerCase();
    return cases.filter((c) => {
      if (caseStatusFilter !== 'all' && c.status !== caseStatusFilter) return false;
      if (!q) return true;
      return (
        c.studentName.toLowerCase().includes(q) ||
        c.className.toLowerCase().includes(q) ||
        (c.officialNote || '').toLowerCase().includes(q)
      );
    });
  }, [cases, caseSearch, caseStatusFilter]);

  const absenceClasses = useMemo(
    () => Array.from(new Set(unexcusedAbsences.map((a) => a.className).filter(Boolean))).sort(),
    [unexcusedAbsences]
  );

  const filteredAbsences = useMemo(() => {
    const q = absenceSearch.trim().toLowerCase();
    return unexcusedAbsences.filter((a) => {
      if (absenceClassFilter !== 'all' && a.className !== absenceClassFilter) return false;
      if (!q) return true;
      return (
        a.studentName.toLowerCase().includes(q) ||
        a.className.toLowerCase().includes(q) ||
        a.date.includes(q) ||
        (a.note || '').toLowerCase().includes(q)
      );
    });
  }, [unexcusedAbsences, absenceSearch, absenceClassFilter]);

  const repeatAbsentStudents = useMemo(() => {
    const map = new Map<
      string,
      { studentId: string; studentName: string; className: string; count: number; lastDate: string }
    >();
    for (const a of unexcusedAbsences) {
      const prev = map.get(a.studentId);
      if (!prev) {
        map.set(a.studentId, {
          studentId: a.studentId,
          studentName: a.studentName,
          className: a.className,
          count: 1,
          lastDate: a.date,
        });
      } else {
        prev.count += 1;
        if (a.date > prev.lastDate) prev.lastDate = a.date;
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count || b.lastDate.localeCompare(a.lastDate));
  }, [unexcusedAbsences]);

  const navItems: NavItem[] = [
    {
      id: 'notifications',
      label: 'Ogohlantirish xatlari',
      icon: Bell,
      badgeCount: unreadNotifs.length,
    },
    {
      id: 'absences',
      label: 'Sababsiz dars qoldirganlar',
      icon: CalendarX2,
      badgeCount: unexcusedAbsences.length,
    },
    {
      id: 'cases',
      label: 'Intizomiy qaydlar',
      icon: FileCheck2,
      badgeCount: openCasesCount,
    },
    {
      id: 'students',
      label: 'Nazoratdagi o‘quvchilar',
      icon: UserCheck,
    },
    {
      id: 'trust_box',
      label: 'Ishonch qutisi',
      icon: MessageSquareHeart,
      badgeCount: newTrustMessagesCount,
    },
    {
      id: 'history',
      label: 'Choralar tarixi',
      icon: History,
    },
    {
      id: 'profile',
      label: 'Profilim',
      icon: UserIcon,
    },
  ];

  const handleReplyTrustMessage = async (msg: TrustBoxMessage) => {
    const replyText = (trustReplyDraft[msg.id] || '').trim();
    if (!replyText) return;
    const status = trustStatusDraft[msg.id] || (msg.status === 'new' ? 'in_review' : msg.status);
    setTrustBusyId(msg.id);
    try {
      await replyTrustBoxMessage({
        staff: profile,
        messageItem: msg,
        status: status === 'new' ? 'in_review' : status,
        replyText,
      });
      setTrustReplyDraft((prev) => ({ ...prev, [msg.id]: '' }));
      setFeedback('Ishonch qutisi murojaatiga javob saqlandi.');
      setTimeout(() => setFeedback(null), 5000);
    } catch (err) {
      setFeedback(formatFirestoreErrorUz(err, 'Javobni saqlashda xatolik yuz berdi.'));
      setTimeout(() => setFeedback(null), 5000);
    } finally {
      setTrustBusyId(null);
    }
  };

  const handleRecordAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCaseForAction || actionNotes.trim().length < 3) return;
    setSubmitting(true);
    try {
      await recordInspectorAction({
        inspector: profile,
        inspectorCase: activeCaseForAction,
        actionType,
        notes: actionNotes.trim(),
        nextStatus,
      });
      setActiveCaseForAction(null);
      setActionNotes('');
      setFeedback('Profilaktik chora va holat tarixi muvaffaqiyatli saqlandi.');
      setTimeout(() => setFeedback(null), 5000);
    } finally {
      setSubmitting(false);
    }
  };

  const statusLabel = (s: InspectorCase['status']) => {
    if (s === 'forwarded_to_inspector') return 'Yangi tasdiqlangan';
    if (s === 'in_progress') return 'Jarayonda';
    if (s === 'closed') return 'Yopilgan';
    return s;
  };

  return (
    <Layout
      profile={profile}
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onSignOut={() => signOutAccount()}
      unreadNotificationsCount={unreadNotifs.length}
      onNotificationBellClick={() => setActiveTab('notifications')}
      onProfileClick={() => setActiveTab('profile')}
    >
      {feedback && (
        <div className="mb-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{feedback}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Compact Executive KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500">Ogohlantirish xatlari</p>
          <p className="font-mono-num text-2xl font-bold text-slate-900 mt-1.5">
            {unreadNotifs.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Jami {notifications.length} ta xat</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500">Sababsiz dars qoldirish</p>
          <p className="font-mono-num text-2xl font-bold text-amber-700 mt-1.5">
            {unexcusedAbsences.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {repeatAbsentStudents.length} nafar o‘quvchi
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500">Intizomiy qaydlar</p>
          <p className="font-mono-num text-2xl font-bold text-red-600 mt-1.5">{openCasesCount}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Ko‘rib chiqilishi kerak</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500">Ko‘rilgan choralar</p>
          <p className="font-mono-num text-2xl font-bold text-emerald-700 mt-1.5">
            {actions.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Qayd etilgan harakatlar</p>
        </div>
      </div>

      {/* TAB 1: OGOHLANTIRISH XATLARI */}
      {activeTab === 'notifications' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Ogohlantirish xatlari va tasdiqlangan bildirishnomalar
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Maktab ma’muriyati tomonidan tasdiqlangan intizomiy ogohlantirish xatlari
              </p>
            </div>
          </div>

          {notifications.length === 0 ? (
            <div className="py-14 text-center border border-dashed border-slate-200 rounded-xl">
              <Bell className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-600">
                Hozircha tasdiqlangan bildirishnomalar mavjud emas.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    !n.isRead ? 'bg-amber-50/50 -mx-3 px-3 rounded-xl' : ''
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                      <span className="text-sm font-bold text-slate-900">{n.title}</span>
                      {!n.isRead && (
                        <span className="text-xs font-bold text-orange-600">· Yangi</span>
                      )}
                    </div>
                    <p className="text-sm text-slate-700">{n.message}</p>
                    <p className="text-xs text-slate-500">
                      O‘quvchi: <strong className="text-slate-800">{n.studentName || '—'}</strong> · Sinf:{' '}
                      <strong className="text-slate-800">{n.className || '—'}</strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setActiveTab('cases')}
                      className="px-3.5 py-2 rounded-lg bg-[#081121] text-white text-xs font-semibold hover:bg-blue-900"
                    >
                      Holatni ko‘rish
                    </button>
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n)}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        O‘qildi
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 1.5: DAVOMATDAN SABABSIZ QOLAYOTGANLAR */}
      {activeTab === 'absences' && (
        <div className="space-y-5">
          {repeatAbsentStudents.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Muntazam sababsiz dars qoldirayotgan o‘quvchilar
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sababsiz dars qoldirishlar soni bo‘yicha saralangan ro‘yxat
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {repeatAbsentStudents.slice(0, 6).map((st) => (
                  <div
                    key={st.studentId}
                    className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{st.studentName}</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {st.className} · Oxirgi: <span className="font-mono-num">{st.lastDate}</span>
                      </p>
                    </div>
                    <span className="font-mono-num text-sm font-extrabold text-red-700 bg-white border border-red-200 px-2.5 py-1 rounded-lg shrink-0">
                      {st.count} kun
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Davomatdan sababsiz qolganlar jurnali
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  O‘qituvchi va sinf rahbarlari tomonidan «Kelmadi (sababsiz)» deb belgilangan kunlar
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={absenceSearch}
                    onChange={(e) => setAbsenceSearch(e.target.value)}
                    placeholder="O‘quvchi, sinf yoki sana..."
                    className="pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 w-52"
                  />
                </div>
                <select
                  value={absenceClassFilter}
                  onChange={(e) => setAbsenceClassFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white text-slate-800"
                >
                  <option value="all">Barcha sinflar</option>
                  {absenceClasses.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filteredAbsences.length === 0 ? (
              <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl">
                <CalendarX2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-600">
                  Sababsiz dars qoldirish qaydlari topilmadi.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-3 pr-4">Sana</th>
                      <th className="py-3 pr-4">O‘quvchi</th>
                      <th className="py-3 pr-4">Sinf</th>
                      <th className="py-3 pr-4">Izoh</th>
                      <th className="py-3">Qayd etdi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAbsences.map((rec) => (
                      <tr key={rec.id} className="hover:bg-slate-50">
                        <td className="py-3 pr-4 font-mono-num text-slate-700 whitespace-nowrap">
                          {rec.date}
                          {rec.lessonOrder ? ` · ${rec.lessonOrder}-dars` : ''}
                        </td>
                        <td className="py-3 pr-4 font-bold text-slate-900 whitespace-nowrap">
                          {rec.studentName}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-slate-700 whitespace-nowrap">
                          {rec.className}
                        </td>
                        <td className="py-3 pr-4 text-slate-600">
                          {rec.note || 'Sababsiz kelmadi'}
                        </td>
                        <td className="py-3 text-xs text-slate-500 whitespace-nowrap">
                          {rec.recordedByName}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: INTIZOMIY QAYDLAR */}
      {activeTab === 'cases' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Intizomiy qaydlar va tasdiqlangan holatlar</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                O‘quvchi ismi, sinfi, qizil belgilar soni va maktab mas’uli izohi
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={caseSearch}
                  onChange={(e) => setCaseSearch(e.target.value)}
                  placeholder="O‘quvchi yoki sinf..."
                  className="pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 w-52"
                />
              </div>
              <select
                value={caseStatusFilter}
                onChange={(e) =>
                  setCaseStatusFilter(
                    e.target.value as 'all' | 'forwarded_to_inspector' | 'in_progress' | 'closed'
                  )
                }
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white text-slate-800"
              >
                <option value="all">Barcha holatlar</option>
                <option value="forwarded_to_inspector">Yangi tasdiqlangan</option>
                <option value="in_progress">Jarayonda</option>
                <option value="closed">Yopilgan</option>
              </select>
            </div>
          </div>

          {filteredCases.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl">
              <FileCheck2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-600">Mos keluvchi holatlar topilmadi.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-3 pr-4">O‘quvchi</th>
                    <th className="py-3 pr-4">Sinf</th>
                    <th className="py-3 pr-4">Qizil belgilar</th>
                    <th className="py-3 pr-4">Mas’ul tasdiqlagan izoh</th>
                    <th className="py-3 pr-4">Holat</th>
                    <th className="py-3 text-right">Chora ko‘rish</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCases.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50 align-top">
                      <td className="py-3.5 pr-4 font-bold text-slate-900 whitespace-nowrap">
                        {c.studentName}
                      </td>
                      <td className="py-3.5 pr-4 font-semibold text-slate-700 whitespace-nowrap">
                        {c.className}
                      </td>
                      <td className="py-3.5 pr-4 font-mono-num font-bold text-red-600 whitespace-nowrap">
                        {c.redFlagCount} ta
                      </td>
                      <td className="py-3.5 pr-4 max-w-md">
                        <p className="text-slate-800">{c.officialNote || c.triggerReason}</p>
                        <p className="text-[11px] text-slate-500 mt-1">
                          Tasdiqladi: {c.verifiedByName || 'Maktab mas’uli'}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                            c.status === 'closed'
                              ? 'text-emerald-700'
                              : c.status === 'in_progress'
                                ? 'text-blue-700'
                                : 'text-orange-600'
                          }`}
                        >
                          {statusLabel(c.status)}
                        </span>
                      </td>
                      <td className="py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveCaseForAction(c);
                            setActionType(ACTION_TYPES[0]);
                            setActionNotes('');
                            setNextStatus(c.status === 'closed' ? 'closed' : 'in_progress');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#081121] text-white text-xs font-semibold hover:bg-blue-900"
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          Chora kiritish
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: RUXSAT BERILGAN O'QUVCHILAR */}
      {activeTab === 'students' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Ruxsat berilgan o‘quvchilar ro‘yxati</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Xavfsizlik siyosatiga ko‘ra siz faqat maktab mas’uli tasdiqlab yuborgan o‘quvchilar ma’lumotini ko‘rasiz. Boshqa o‘quvchilar ma’lumotlari yopiq.
            </p>
          </div>

          {authorizedStudents.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl">
              <UserCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-600">
                Hozircha sizga biriktirilgan o‘quvchilar yo‘q.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {authorizedStudents.map((st) => (
                <div
                  key={st.studentId}
                  className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-base font-bold text-slate-900">{st.studentName}</p>
                      <p className="text-xs font-semibold text-blue-800">{st.className} sinfi</p>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-md">
                      {st.redFlagCount} qizil belgi
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 bg-white border border-slate-200 rounded-lg p-2.5">
                    {st.latestOfficialNote}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                    <span>Holat: {statusLabel(st.latestStatus)}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const parts = st.studentName.trim().split(/\s+/);
                        setProfileLookup({
                          uid: st.studentId,
                          fallback: {
                            uid: st.studentId,
                            firstName: parts[0] || st.studentName,
                            lastName: parts.slice(1).join(' '),
                            role: 'student',
                            className: st.className,
                          },
                        });
                      }}
                      className="font-semibold text-blue-700 hover:underline"
                    >
                      Profilni ko‘rish ({st.caseCount})
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3.5: ISHONCH QUTISI (ANONIM VA PSIXOLOGIK MUROJAATLAR) */}
      {activeTab === 'trust_box' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <MessageSquareHeart className="w-5 h-5 text-[#F2BA1D]" />
                Ishonch qutisi — Murojaatlar ({trustBoxMessages.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                O‘quvchilar tomonidan psixolog va profilaktika inspektoriga yuborilgan maxfiy va anonim murojaatlar
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg shrink-0">
              <Lock className="w-3.5 h-3.5 text-[#0A1E3D]" />
              Anonim yuboruvchilar shaxsi sir saqlanadi
            </span>
          </div>

          {trustBoxMessages.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl">
              <MessageSquareHeart className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-600">
                Hozircha Ishonch qutisiga yangi murojaatlar kelib tushmagan.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {trustBoxMessages.map((msg) => {
                const displaySender = msg.isAnonymous ? 'Anonim o‘quvchi' : msg.senderDisplayName;
                const selectedSt =
                  trustStatusDraft[msg.id] || (msg.status === 'new' ? 'in_review' : msg.status);
                return (
                  <div
                    key={msg.id}
                    className={`rounded-xl border p-4 sm:p-5 space-y-3 ${
                      msg.status === 'new'
                        ? 'border-amber-300 bg-amber-50/40'
                        : 'border-slate-200 bg-slate-50/50'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">{msg.subject}</span>
                          <span className="text-xs font-semibold text-[#0A1E3D] bg-slate-200/70 px-2 py-0.5 rounded-md">
                            {msg.category}
                          </span>
                          <span className="text-xs font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
                            {msg.recipientRole === 'psychologist'
                              ? 'Maktab psixologiga'
                              : 'Profilaktika inspektoriga'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">
                          Yuboruvchi: <strong className="text-slate-900">{displaySender}</strong>
                          {!msg.isAnonymous && msg.className ? ` · Sinf: ${msg.className}` : ''}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                          msg.status === 'resolved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : msg.status === 'in_review'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {msg.status === 'resolved'
                          ? 'Hal qilindi'
                          : msg.status === 'in_review'
                            ? 'Ko‘rib chiqilmoqda'
                            : 'Yangi'}
                      </span>
                    </div>

                    <p className="text-sm text-slate-800 bg-white border border-slate-200 rounded-xl p-3.5 leading-relaxed whitespace-pre-line">
                      {msg.message}
                    </p>

                    {msg.replyText && (
                      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs space-y-1">
                        <p className="font-bold text-emerald-900">
                          Yuborilgan javob ({msg.repliedByName || 'Mas’ul'}):
                        </p>
                        <p className="text-emerald-950 leading-relaxed">{msg.replyText}</p>
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
                      <select
                        value={selectedSt}
                        onChange={(e) =>
                          setTrustStatusDraft((prev) => ({
                            ...prev,
                            [msg.id]: e.target.value as TrustBoxStatus,
                          }))
                        }
                        className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white text-slate-800"
                      >
                        <option value="in_review">Ko‘rib chiqilmoqda</option>
                        <option value="resolved">Hal qilindi</option>
                      </select>
                      <input
                        type="text"
                        maxLength={1000}
                        value={trustReplyDraft[msg.id] ?? ''}
                        onChange={(e) =>
                          setTrustReplyDraft((prev) => ({ ...prev, [msg.id]: e.target.value }))
                        }
                        placeholder="O‘quvchiga maxfiy javob yoki maslahat yozing..."
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                      />
                      <button
                        type="button"
                        disabled={trustBusyId === msg.id || !(trustReplyDraft[msg.id] || '').trim()}
                        onClick={() => handleReplyTrustMessage(msg)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#081121] text-white text-xs font-semibold hover:bg-blue-900 disabled:opacity-50 shrink-0"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Javob yuborish
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: BILDIRISHNOMALAR VA CHORALAR TARIXI */}
      {activeTab === 'history' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Ko‘rilgan choralar va tarix</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Inspektor tomonidan qayd etilgan barcha profilaktik tadbirlarning o‘zgarmas tarixi
            </p>
          </div>

          {actions.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl">
              <History className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-600">Hozircha chora tarixi mavjud emas.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {actions.map((act) => (
                <div key={act.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                  <div>
                    <p className="font-bold text-slate-900">
                      {act.studentName} ({act.className}) —{' '}
                      <span className="text-blue-800">{act.actionType}</span>
                    </p>
                    <p className="text-slate-700 mt-0.5">{act.notes}</p>
                  </div>
                  <span className="text-xs font-medium text-slate-500 shrink-0">
                    Inspektor: {act.inspectorName}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: PROFILIM */}
      {activeTab === 'profile' && (
        <ProfilePanel
          currentUserAccount={profile}
          viewProfile={toOwnViewableProfile(profile)}
          isOwnProfile={true}
        />
      )}

      {/* RECORD INSPECTOR ACTION MODAL */}
      {activeCaseForAction && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                Profilaktik chora kiritish: {activeCaseForAction.studentName}
              </h3>
              <button type="button" onClick={() => setActiveCaseForAction(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs space-y-1 mb-4">
              <p className="font-bold text-slate-900">
                {activeCaseForAction.studentName} · {activeCaseForAction.className} ·{' '}
                <span className="text-red-600">{activeCaseForAction.redFlagCount} ta qizil belgi</span>
              </p>
              <p className="text-slate-700">
                Mas’ul izohi: {activeCaseForAction.officialNote || activeCaseForAction.triggerReason}
              </p>
            </div>

            <form onSubmit={handleRecordAction} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Ko‘rilgan chora turi
                </label>
                <select
                  value={actionType}
                  onChange={(e) => setActionType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white text-slate-900"
                >
                  {ACTION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Holat maqomi
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNextStatus('in_progress')}
                    className={`py-2 px-3 rounded-lg border text-xs font-bold ${
                      nextStatus === 'in_progress'
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'border-slate-300 text-slate-700'
                    }`}
                  >
                    Jarayonda (Monitoring)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNextStatus('closed')}
                    className={`py-2 px-3 rounded-lg border text-xs font-bold ${
                      nextStatus === 'closed'
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'border-slate-300 text-slate-700'
                    }`}
                  >
                    Holatni yopish
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Batafsil xulosa va natija
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={3}
                  maxLength={600}
                  value={actionNotes}
                  onChange={(e) => setActionNotes(e.target.value)}
                  placeholder="O‘tkazilgan suhbat, ota-ona bilan kelishuv va ko‘rilgan choralar haqida yozing..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveCaseForAction(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-[#081121] text-white text-sm font-semibold hover:bg-blue-900 disabled:opacity-50"
                >
                  {submitting ? 'Saqlanmoqda...' : 'Saqlash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <UserProfileModal
        viewer={profile}
        target={profileLookup}
        onClose={() => setProfileLookup(null)}
      />
    </Layout>
  );
};
