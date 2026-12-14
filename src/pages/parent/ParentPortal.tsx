import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  AlertCircle,
  Award,
  Bell,
  BookOpen,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  ExternalLink,
  FileText,
  Heart,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Send,
  TrendingUp,
  User as UserIcon,
  Users,
  XCircle,
} from 'lucide-react';
import { Layout, NavItem } from '../../components/Layout';
import { ProfilePanel } from '../../components/ProfilePanel';
import { OperationType, db, handleFirestoreError } from '../../firebase/config';
import {
  ViewableUserProfile,
  fetchViewableUserProfile,
  formatFirestoreErrorUz,
  markClassAnnouncementReadByParent,
  markNotificationRead,
  signOutAccount,
  submitParentExcuseRequest,
  toggleClassStoryReaction,
} from '../../services/schoolService';
import {
  AnnouncementRead,
  AttendanceRecord,
  BehaviorLog,
  ClassAnnouncement,
  ClassStory,
  ClassStoryReaction,
  ClassStoryReactionType,
  DAYS_OF_WEEK,
  GradeRecord,
  HomeworkCompletion,
  HomeworkCompletionStatus,
  HomeworkItem,
  NotificationItem,
  ParentExcuseRequest,
  ScheduleEntry,
  SchoolClass,
  UserAccount,
} from '../../types/school';

interface ParentPortalProps {
  profile: UserAccount;
}

type ParentTab =
  | 'overview'
  | 'grades'
  | 'homework'
  | 'attendance'
  | 'schedule'
  | 'announcements'
  | 'stories'
  | 'excuses'
  | 'notifications'
  | 'profile';

const REASON_CATEGORIES = [
  'Salomatlik / Tibbiy spravka',
  'Oilaviy sabab',
  'Musobaqa / Olimpiada / Tadbir',
  'Boshqa uzrli sabab',
];

export const ParentPortal: React.FC<ParentPortalProps> = ({ profile }) => {
  const [activeTab, setActiveTab] = useState<ParentTab>('overview');
  const [childClass, setChildClass] = useState<SchoolClass | null>(null);
  const [schedules, setSchedules] = useState<ScheduleEntry[]>([]);
  const [grades, setGrades] = useState<GradeRecord[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [behaviors, setBehaviors] = useState<BehaviorLog[]>([]);
  const [excuses, setExcuses] = useState<ParentExcuseRequest[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [classAnnouncements, setClassAnnouncements] = useState<ClassAnnouncement[]>([]);
  const [announcementReads, setAnnouncementReads] = useState<AnnouncementRead[]>([]);
  const [markingReadId, setMarkingReadId] = useState<string | null>(null);
  const [homeworks, setHomeworks] = useState<HomeworkItem[]>([]);
  const [homeworkCompletions, setHomeworkCompletions] = useState<HomeworkCompletion[]>([]);
  const [classStories, setClassStories] = useState<ClassStory[]>([]);
  const [storyReactions, setStoryReactions] = useState<ClassStoryReaction[]>([]);
  const [storyReactionBusyId, setStoryReactionBusyId] = useState<string | null>(null);

  const [subjectFilter, setSubjectFilter] = useState('all');
  const [selectedDay, setSelectedDay] = useState<number>(() => {
    const jsDay = new Date().getDay();
    return jsDay >= 1 && jsDay <= 6 ? jsDay : 1;
  });

  // Excuse form state
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [dateFrom, setDateFrom] = useState(todayIso);
  const [dateTo, setDateTo] = useState(todayIso);
  const [reasonCategory, setReasonCategory] = useState(REASON_CATEGORIES[0]);
  const [reasonText, setReasonText] = useState('');
  const [attachmentNote, setAttachmentNote] = useState('');
  const [submittingExcuse, setSubmittingExcuse] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Profile state
  const [ownViewProfile, setOwnViewProfile] = useState<ViewableUserProfile | null>(null);

  const childStudentId = profile.childStudentId || '';
  const childClassId = profile.childClassId || '';
  const childName = profile.childStudentName || 'Biriktirilgan o‘quvchi';
  const childClassName = childClass?.name || profile.childClassName || '—';

  useEffect(() => {
    if (!childClassId) return;
    const unsub = onSnapshot(doc(db, 'classes', childClassId), (snap) => {
      if (snap.exists()) {
        setChildClass(snap.data() as SchoolClass);
      }
    });
    return () => unsub();
  }, [childClassId]);

  useEffect(() => {
    if (!childClassId) return;
    const q = query(
      collection(db, 'schedules'),
      where('classId', '==', childClassId),
      where('isPublished', '==', true)
    );
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => d.data() as ScheduleEntry);
      list.sort((a, b) =>
        a.dayOfWeek !== b.dayOfWeek ? a.dayOfWeek - b.dayOfWeek : a.lessonOrder - b.lessonOrder
      );
      setSchedules(list);
    });
    return () => unsub();
  }, [childClassId]);

  useEffect(() => {
    if (!childStudentId) return;
    const qGrades = query(collection(db, 'grades'), where('studentId', '==', childStudentId));
    const unsubGrades = onSnapshot(qGrades, (snap) => {
      const list = snap.docs.map((d) => d.data() as GradeRecord);
      list.sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return (b.lessonOrder || 0) - (a.lessonOrder || 0);
      });
      setGrades(list);
    });

    const qAtt = query(collection(db, 'attendance'), where('studentId', '==', childStudentId));
    const unsubAtt = onSnapshot(qAtt, (snap) => {
      const list = snap.docs.map((d) => d.data() as AttendanceRecord);
      list.sort((a, b) => b.date.localeCompare(a.date));
      setAttendance(list);
    });

    const qBeh = query(collection(db, 'behavior_logs'), where('studentId', '==', childStudentId));
    const unsubBeh = onSnapshot(qBeh, (snap) => {
      const list = snap.docs.map((d) => d.data() as BehaviorLog);
      list.sort((a, b) => b.date.localeCompare(a.date));
      setBehaviors(list);
    });

    return () => {
      unsubGrades();
      unsubAtt();
      unsubBeh();
    };
  }, [childStudentId]);

  useEffect(() => {
    const qExc = query(
      collection(db, 'parent_excuse_requests'),
      where('parentId', '==', profile.uid)
    );
    const unsubExc = onSnapshot(qExc, (snap) => {
      const list = snap.docs.map((d) => d.data() as ParentExcuseRequest);
      list.sort((a, b) => {
        const at = a.createdAt?.toMillis?.() || 0;
        const bt = b.createdAt?.toMillis?.() || 0;
        return bt - at;
      });
      setExcuses(list);
    });

    const qNotif = query(
      collection(db, 'notifications'),
      where('recipientId', '==', profile.uid)
    );
    const unsubNotif = onSnapshot(qNotif, (snap) => {
      const list = snap.docs.map((d) => d.data() as NotificationItem);
      list.sort((a, b) => {
        const at = a.createdAt?.toMillis?.() || 0;
        const bt = b.createdAt?.toMillis?.() || 0;
        return bt - at;
      });
      setNotifications(list);
    });

    return () => {
      unsubExc();
      unsubNotif();
    };
  }, [profile.uid]);

  useEffect(() => {
    if (!childClassId) return;
    const qAnn = query(
      collection(db, 'class_announcements'),
      where('classId', '==', childClassId)
    );
    const unsubAnn = onSnapshot(
      qAnn,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ClassAnnouncement);
        list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setClassAnnouncements(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'class_announcements')
    );

    const qHw = query(collection(db, 'homeworks'), where('isPublished', '==', true));
    const unsubHw = onSnapshot(
      qHw,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as HomeworkItem)
          .filter((h) => h.classId === childClassId)
          .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
        setHomeworks(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'homeworks')
    );

    return () => {
      unsubAnn();
      unsubHw();
    };
  }, [childClassId]);

  useEffect(() => {
    if (!childStudentId) return;
    const qComp = query(
      collection(db, 'homework_completions'),
      where('studentId', '==', childStudentId)
    );
    const unsubComp = onSnapshot(
      qComp,
      (snap) => setHomeworkCompletions(snap.docs.map((d) => d.data() as HomeworkCompletion)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'homework_completions')
    );
    return () => unsubComp();
  }, [childStudentId]);

  useEffect(() => {
    const qReads = query(
      collection(db, 'announcement_reads'),
      where('parentId', '==', profile.uid)
    );
    const unsubReads = onSnapshot(
      qReads,
      (snap) => setAnnouncementReads(snap.docs.map((d) => d.data() as AnnouncementRead)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'announcement_reads')
    );

    const qStoryReacts = query(
      collection(db, 'class_story_reactions'),
      where('userId', '==', profile.uid)
    );
    const unsubStoryReacts = onSnapshot(
      qStoryReacts,
      (snap) => setStoryReactions(snap.docs.map((d) => d.data() as ClassStoryReaction)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'class_story_reactions')
    );

    return () => {
      unsubReads();
      unsubStoryReacts();
    };
  }, [profile.uid]);

  useEffect(() => {
    const unsubStories = onSnapshot(
      collection(db, 'class_stories'),
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as ClassStory)
          .filter((s) => s.classId === 'all' || (childClassId ? s.classId === childClassId : false))
          .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setClassStories(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'class_stories')
    );
    return () => unsubStories();
  }, [childClassId]);

  useEffect(() => {
    if (activeTab !== 'profile') return;
    let active = true;
    (async () => {
      const vp = await fetchViewableUserProfile({
        viewerUid: profile.uid,
        viewerRole: profile.role,
        targetUid: profile.uid,
        fallback: profile,
      });
      if (active) setOwnViewProfile(vp);
    })();
    return () => {
      active = false;
    };
  }, [activeTab, profile]);

  const gpa = useMemo(() => {
    if (grades.length === 0) return '—';
    const sum = grades.reduce((acc, g) => acc + g.score, 0);
    return (sum / grades.length).toFixed(2);
  }, [grades]);

  const attendanceSummary = useMemo(() => {
    const present = attendance.filter((a) => a.status === 'present').length;
    const absent = attendance.filter((a) => a.status === 'absent').length;
    const excused = attendance.filter((a) => a.status === 'excused').length;
    const total = attendance.length;
    const rate = total > 0 ? Math.round(((present + excused) / total) * 100) : 100;
    return { present, absent, excused, total, rate };
  }, [attendance]);

  const todayLessons = useMemo(() => {
    const jsDay = new Date().getDay();
    const dayNum = jsDay >= 1 && jsDay <= 6 ? jsDay : 1;
    return schedules.filter((s) => s.dayOfWeek === dayNum);
  }, [schedules]);

  const uniqueSubjects = useMemo(() => {
    const set = new Set(grades.map((g) => g.subject));
    return Array.from(set).sort();
  }, [grades]);

  const filteredGrades = useMemo(() => {
    if (subjectFilter === 'all') return grades;
    return grades.filter((g) => g.subject === subjectFilter);
  }, [grades, subjectFilter]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const pendingExcusesCount = useMemo(
    () => excuses.filter((e) => e.status === 'pending').length,
    [excuses]
  );

  const readAnnouncementIds = useMemo(
    () => new Set(announcementReads.map((r) => r.announcementId)),
    [announcementReads]
  );

  const unreadAnnouncementsCount = useMemo(
    () => classAnnouncements.filter((a) => !readAnnouncementIds.has(a.id)).length,
    [classAnnouncements, readAnnouncementIds]
  );

  const completionByHomeworkId = useMemo(() => {
    const map = new Map<string, HomeworkCompletion>();
    for (const c of homeworkCompletions) {
      map.set(c.homeworkId, c);
    }
    return map;
  }, [homeworkCompletions]);

  const getHomeworkStatus = (hwId: string): HomeworkCompletionStatus | 'pending' => {
    const comp = completionByHomeworkId.get(hwId);
    if (!comp) return 'pending';
    if (comp.status) return comp.status;
    return comp.completed ? 'approved' : 'pending';
  };

  const completedHomeworkIds = useMemo(
    () =>
      new Set(
        homeworkCompletions
          .filter((c) => c.status === 'approved' || c.status === 'submitted' || (!c.status && c.completed))
          .map((c) => c.homeworkId)
      ),
    [homeworkCompletions]
  );

  const pendingHomeworksCount = useMemo(
    () => homeworks.filter((h) => !completedHomeworkIds.has(h.id)).length,
    [homeworks, completedHomeworkIds]
  );

  const reactionByStoryId = useMemo(() => {
    const map = new Map<string, ClassStoryReaction>();
    for (const r of storyReactions) {
      map.set(r.storyId, r);
    }
    return map;
  }, [storyReactions]);

  const weeklySummary = useMemo(() => {
    const now = new Date();
    const day = now.getDay(); // 0=Sun..6=Sat
    const diffToMon = day === 0 ? -6 : 1 - day;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diffToMon);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    const toLocalIso = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${dd}`;
    };

    const weekStartIso = toLocalIso(monday);
    const weekEndIso = toLocalIso(sunday);

    const weeklyGrades = grades.filter((g) => g.date >= weekStartIso && g.date <= weekEndIso);
    const weeklyGradesAvg =
      weeklyGrades.length > 0
        ? (weeklyGrades.reduce((acc, g) => acc + g.score, 0) / weeklyGrades.length).toFixed(2)
        : '—';
    const weeklyFives = weeklyGrades.filter((g) => g.score === 5).length;

    const weeklyAtt = attendance.filter((a) => a.date >= weekStartIso && a.date <= weekEndIso);
    const weeklyAttOk = weeklyAtt.filter((a) => a.status === 'present' || a.status === 'excused').length;
    const weeklyAttAbsent = weeklyAtt.filter((a) => a.status === 'absent').length;
    const weeklyAttRate =
      weeklyAtt.length > 0 ? Math.round((weeklyAttOk / weeklyAtt.length) * 100) : null;

    let hwApproved = 0;
    let hwSubmitted = 0;
    for (const hw of homeworks) {
      const st = getHomeworkStatus(hw.id);
      if (st === 'approved') hwApproved += 1;
      else if (st === 'submitted') hwSubmitted += 1;
    }
    const hwDone = hwApproved + hwSubmitted;
    const hwPct = homeworks.length > 0 ? Math.round((hwDone / homeworks.length) * 100) : 100;

    return {
      weekStartIso,
      weekEndIso,
      gradesCount: weeklyGrades.length,
      gradesAvg: weeklyGradesAvg,
      fivesCount: weeklyFives,
      attTotal: weeklyAtt.length,
      attOk: weeklyAttOk,
      attAbsent: weeklyAttAbsent,
      attRate: weeklyAttRate,
      hwTotal: homeworks.length,
      hwDone,
      hwApproved,
      hwPct,
    };
  }, [grades, attendance, homeworks, completionByHomeworkId]);

  const handleToggleStoryReaction = async (story: ClassStory, reaction: ClassStoryReactionType) => {
    setStoryReactionBusyId(`${story.id}_${reaction}`);
    try {
      await toggleClassStoryReaction({
        user: profile,
        story,
        reaction,
      });
    } catch (err) {
      setNotice({ type: 'error', text: formatFirestoreErrorUz(err) });
    } finally {
      setStoryReactionBusyId(null);
    }
  };

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Bosh sahifa', icon: LayoutDashboard },
    { id: 'grades', label: 'Baholar kundaligi', icon: Award },
    {
      id: 'homework',
      label: 'Uyga vazifalar',
      icon: ClipboardList,
      badgeCount: pendingHomeworksCount > 0 ? pendingHomeworksCount : undefined,
    },
    { id: 'attendance', label: 'Kunlik davomat', icon: ClipboardCheck },
    { id: 'schedule', label: 'Dars jadvali', icon: Calendar },
    {
      id: 'announcements',
      label: 'Sinf e’lonlari',
      icon: Megaphone,
      badgeCount: unreadAnnouncementsCount > 0 ? unreadAnnouncementsCount : undefined,
    },
    {
      id: 'stories',
      label: 'Sinf hayoti',
      icon: Camera,
      badgeCount: classStories.length > 0 ? classStories.length : undefined,
    },
    {
      id: 'excuses',
      label: 'Ma’lumotnoma (Ariza)',
      icon: FileText,
      badgeCount: pendingExcusesCount,
    },
    {
      id: 'notifications',
      label: 'Bildirishnomalar',
      icon: Bell,
      badgeCount: unreadCount,
    },
    { id: 'profile', label: 'Profilim', icon: UserIcon },
    { id: 'logout', label: 'Tizimdan chiqish', icon: LogOut },
  ];

  const handleSubmitExcuse = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (!childStudentId || !childClassId) {
      setNotice({
        type: 'error',
        text: 'Farzandingiz hisobi hali administrator tomonidan bog‘lanmagan.',
      });
      return;
    }
    setSubmittingExcuse(true);
    try {
      await submitParentExcuseRequest({
        parent: profile,
        studentId: childStudentId,
        studentName: childName,
        classId: childClassId,
        className: childClassName,
        homeroomTeacherId: childClass?.homeroomTeacherId,
        dateFrom,
        dateTo,
        reasonCategory,
        reasonText,
        attachmentNote,
      });
      setReasonText('');
      setAttachmentNote('');
      setNotice({
        type: 'success',
        text: 'Ma’lumotnoma (ariza) sinf rahbariga muvaffaqiyatli yuborildi!',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: formatFirestoreErrorUz(err),
      });
    } finally {
      setSubmittingExcuse(false);
    }
  };

  return (
    <Layout
      profile={profile}
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={(id) => setActiveTab(id as ParentTab)}
      onSignOut={() => signOutAccount()}
      unreadNotificationsCount={unreadCount}
      onNotificationBellClick={() => setActiveTab('notifications')}
      onProfileClick={() => setActiveTab('profile')}
      themeVariant="parent"
    >
      <div className="space-y-6">
        {/* Missing Child Link Alert */}
        {(!childStudentId || !childClassId) && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex items-start gap-3 text-amber-900">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-bold text-sm">Farzand profili bog‘lanishi kutilmoqda</h2>
              <p className="text-xs mt-1 leading-relaxed">
                Hisobingiz tasdiqlangan, biroq o‘quvchi profiliga bog‘lash yakunlanmagan. Maktab
                administratoriga murojaat qiling.
              </p>
            </div>
          </div>
        )}

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Hero Banner */}
            <section className="rounded-3xl bg-gradient-to-br from-[#0A1E3D] via-[#0F2B56] to-[#08162E] p-6 sm:p-8 text-white shadow-lg border border-[#1E3B6B]">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#F2BA1D]/15 border border-[#F2BA1D]/30 text-[#F2BA1D] text-xs font-bold">
                    <Users className="w-3.5 h-3.5" />
                    Ota-onalar nazorat kabineti
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                    Assalomu alaykum, {profile.firstName} {profile.lastName}!
                  </h2>
                  <p className="text-sm text-slate-300">
                    Farzandingiz:{' '}
                    <strong className="text-white">{childName}</strong> · Sinf:{' '}
                    <strong className="text-[#F2BA1D]">{childClassName}</strong>
                    {childClass?.homeroomTeacherName && (
                      <>
                        {' '}
                        · Sinf rahbari:{' '}
                        <strong className="text-white">{childClass.homeroomTeacherName}</strong>
                      </>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('excuses')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F2BA1D] hover:bg-[#e5ae14] text-[#0A1E3D] text-xs sm:text-sm font-extrabold transition-colors shadow-xs"
                  >
                    <FileText className="w-4 h-4" />
                    Sinf rahbariga ma’lumotnoma yuborish
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-6">
                <div className="rounded-2xl bg-white/[0.07] border border-white/10 p-4">
                  <p className="text-xs text-slate-300">O‘rtacha baho (GPA)</p>
                  <p className="font-mono-num text-2xl font-extrabold text-[#F2BA1D] mt-1">{gpa}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{grades.length} ta baho</p>
                </div>
                <div className="rounded-2xl bg-white/[0.07] border border-white/10 p-4">
                  <p className="text-xs text-slate-300">Davomat ko‘rsatkichi</p>
                  <p className="font-mono-num text-2xl font-extrabold text-emerald-300 mt-1">
                    {attendanceSummary.rate}%
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Sababsiz: {attendanceSummary.absent} kun
                  </p>
                </div>
                <div className="rounded-2xl bg-white/[0.07] border border-white/10 p-4">
                  <p className="text-xs text-slate-300">Bugungi darslar</p>
                  <p className="font-mono-num text-2xl font-extrabold text-white mt-1">
                    {todayLessons.length}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{childClassName} jadvali</p>
                </div>
                <div className="rounded-2xl bg-white/[0.07] border border-white/10 p-4">
                  <p className="text-xs text-slate-300">Yuborilgan arizalar</p>
                  <p className="font-mono-num text-2xl font-extrabold text-white mt-1">
                    {excuses.length}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Kutilmoqda: {pendingExcusesCount} ta
                  </p>
                </div>
              </div>
            </section>

            {/* HAFTALIK QISQA XULOSA (WEEKLY QUICK SUMMARY) */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#0A1E3D] flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-[#C69214]" />
                    Haftalik qisqa xulosa ({childName})
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 font-mono-num">
                    Davr: {weeklySummary.weekStartIso} — {weeklySummary.weekEndIso}
                  </p>
                </div>
                <span className="text-xs font-bold px-3 py-1 rounded-lg bg-[#0A1E3D] text-[#F2BA1D]">
                  {childClassName}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
                    <span>Shu haftadagi baholar</span>
                    <Award className="w-4 h-4 text-[#C69214]" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono-num text-2xl font-extrabold text-[#0A1E3D]">
                      {weeklySummary.gradesAvg}
                    </span>
                    <span className="text-xs text-slate-500 font-mono-num">
                      o‘rtacha · {weeklySummary.gradesCount} ta baho
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-700 font-semibold">
                    A’lo (5) baholar: {weeklySummary.fivesCount} ta
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
                    <span>Haftalik davomat</span>
                    <ClipboardCheck className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono-num text-2xl font-extrabold text-emerald-700">
                      {weeklySummary.attRate !== null ? `${weeklySummary.attRate}%` : '—'}
                    </span>
                    <span className="text-xs text-slate-500 font-mono-num">
                      {weeklySummary.attTotal > 0
                        ? `${weeklySummary.attOk}/${weeklySummary.attTotal} kun`
                        : 'Hali belgilanmagan'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Sababsiz qoldirgan: <strong>{weeklySummary.attAbsent} kun</strong>
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
                    <span>Uyga vazifa bajarilishi</span>
                    <ClipboardList className="w-4 h-4 text-blue-700" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono-num text-2xl font-extrabold text-[#0A1E3D]">
                      {weeklySummary.hwPct}%
                    </span>
                    <span className="text-xs text-slate-500 font-mono-num">
                      {weeklySummary.hwDone} / {weeklySummary.hwTotal} ta
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden mt-1">
                    <div
                      className="h-full bg-[#F2BA1D] rounded-full transition-all"
                      style={{ width: `${weeklySummary.hwPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Unread Homeroom Class Announcement Banner */}
            {classAnnouncements.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[#0A1E3D] flex items-center gap-2">
                    <Megaphone className="w-5 h-5 text-[#C69214]" />
                    Sinf rahbari e’loni ({childClassName})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('announcements')}
                    className="text-xs font-semibold text-blue-700 hover:underline"
                  >
                    Barcha e’lonlar ({classAnnouncements.length}) →
                  </button>
                </div>
                {(() => {
                  const latest = classAnnouncements[0];
                  const isRead = readAnnouncementIds.has(latest.id);
                  return (
                    <div
                      className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isRead
                          ? 'bg-slate-50/70 border-slate-200'
                          : 'bg-amber-50/70 border-amber-300'
                      }`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-bold px-2 py-0.5 rounded bg-[#0A1E3D] text-[#F2BA1D]">
                            {latest.category}
                          </span>
                          <span className="text-slate-500">Sinf rahbari: {latest.teacherName}</span>
                        </div>
                        <h4 className="font-bold text-sm text-slate-900">{latest.title}</h4>
                        <p className="text-xs text-slate-700 line-clamp-2">{latest.message}</p>
                      </div>
                      {isRead ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg shrink-0 self-start sm:self-center">
                          <Check className="w-3.5 h-3.5" /> Tanishildi
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={markingReadId === latest.id}
                          onClick={async () => {
                            setMarkingReadId(latest.id);
                            try {
                              await markClassAnnouncementReadByParent({
                                parent: profile,
                                announcement: latest,
                              });
                            } catch (err) {
                              setNotice({ type: 'error', text: formatFirestoreErrorUz(err) });
                            } finally {
                              setMarkingReadId(null);
                            }
                          }}
                          className="px-3.5 py-2 rounded-xl bg-[#0A1E3D] hover:bg-[#122e5c] text-[#F2BA1D] text-xs font-extrabold shrink-0 whitespace-nowrap self-start sm:self-center disabled:opacity-50"
                        >
                          {markingReadId === latest.id ? 'Saqlanmoqda...' : 'Tanishdim (O‘qildi)'}
                        </button>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Quick 2-col Summary */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Today's Schedule */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-base font-bold text-[#0A1E3D] flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-[#C69214]" />
                    Bugungi dars jadvali ({childClassName})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('schedule')}
                    className="text-xs font-semibold text-blue-700 hover:underline"
                  >
                    To‘liq jadval →
                  </button>
                </div>

                {todayLessons.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">
                    Bugun uchun dars jadvali kiritilmagan.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {todayLessons.map((lesson) => (
                      <div
                        key={lesson.id}
                        className="py-3 flex items-center justify-between gap-3 text-sm"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-7 h-7 rounded-lg bg-[#0A1E3D] text-[#F2BA1D] font-mono-num text-xs font-bold flex items-center justify-center shrink-0">
                            {lesson.lessonOrder}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">{lesson.subject}</p>
                            <p className="text-xs text-slate-500 truncate">
                              {lesson.teacherName} · {lesson.room}-xona
                            </p>
                          </div>
                        </div>
                        <span className="font-mono-num text-xs font-semibold text-slate-600 shrink-0">
                          {lesson.startTime}–{lesson.endTime}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Latest Grades */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-base font-bold text-[#0A1E3D] flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-[#C69214]" />
                    So‘nggi baholar
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('grades')}
                    className="text-xs font-semibold text-blue-700 hover:underline"
                  >
                    Barcha baholar →
                  </button>
                </div>

                {grades.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">
                    Hozircha baholar kiritilmagan.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {grades.slice(0, 6).map((g) => (
                      <div
                        key={g.id}
                        className="py-3 flex items-center justify-between gap-3 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 truncate">{g.subject}</p>
                          <p className="text-xs text-slate-500 truncate">
                            {g.teacherName} · {g.date}
                          </p>
                        </div>
                        <span
                          className={`font-mono-num text-sm font-extrabold px-2.5 py-1 rounded-lg shrink-0 ${
                            g.score >= 4
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : g.score === 3
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-red-50 text-red-700 border border-red-200'
                          }`}
                        >
                          {g.score}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Behavior Highlights */}
            {behaviors.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-3">
                <h3 className="text-base font-bold text-[#0A1E3D]">Xulq-atvor qaydnomasi</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {behaviors.slice(0, 4).map((b) => (
                    <div
                      key={b.id}
                      className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                        b.severity === 'positive'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : b.severity === 'warning'
                            ? 'bg-amber-50 border-amber-200 text-amber-900'
                            : 'bg-red-50 border-red-200 text-red-900'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span>
                          {b.severity === 'positive'
                            ? 'Rag‘batlantirish'
                            : b.severity === 'warning'
                              ? 'Ogohlantirish'
                              : 'Qizil belgi'}
                        </span>
                        <span className="font-mono-num">{b.date}</span>
                      </div>
                      <p>{b.reason}</p>
                      <p className="opacity-75">Ustoz: {b.teacherName}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Child Homework Status Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base font-bold text-[#0A1E3D] flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-[#C69214]" />
                  Farzandingizning uyga vazifalari ({homeworks.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('homework')}
                  className="text-xs font-semibold text-blue-700 hover:underline"
                >
                  Barchasi →
                </button>
              </div>
              {homeworks.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 text-center">
                  Hozircha sinfga faol uyga vazifalar biriktirilmagan.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {homeworks.slice(0, 4).map((hw) => {
                    const status = getHomeworkStatus(hw.id);
                    return (
                      <div
                        key={hw.id}
                        className="rounded-xl border border-slate-200 p-3.5 bg-slate-50/70 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className="font-bold text-[#0A1E3D]">{hw.subject}</span>
                            <span className="text-slate-400">·</span>
                            <span className="font-mono-num text-slate-500">Muddat: {hw.dueDate}</span>
                          </div>
                          <p className="text-xs font-bold text-slate-900 truncate">{hw.title}</p>
                        </div>
                        <span
                          className={`text-[11px] font-bold px-2 py-1 rounded-lg shrink-0 ${
                            status === 'approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : status === 'submitted'
                                ? 'bg-blue-100 text-blue-800'
                                : status === 'revision_requested'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {status === 'approved'
                            ? 'Bajarildi ✓'
                            : status === 'submitted'
                              ? 'Topshirildi'
                              : status === 'revision_requested'
                                ? 'Qayta ishlash'
                                : 'Kutilmoqda'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* «Sinf hayoti» lentasi preview */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base font-bold text-[#0A1E3D] flex items-center gap-2">
                  <Camera className="w-5 h-5 text-[#C69214]" />
                  Sinf hayoti lentasi ({classStories.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('stories')}
                  className="text-xs font-semibold text-blue-700 hover:underline"
                >
                  Barchasi →
                </button>
              </div>
              {classStories.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 text-center">
                  Hozircha sinf hayotidan postlar joylanmagan.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {classStories.slice(0, 2).map((story) => {
                    const myReact = reactionByStoryId.get(story.id);
                    return (
                      <div
                        key={story.id}
                        className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50/50 flex flex-col justify-between"
                      >
                        <div>
                          {story.imageUrl && (
                            <div className="aspect-[16/9] bg-slate-100 overflow-hidden">
                              <img
                                src={story.imageUrl}
                                alt={story.title}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                          <div className="p-4 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                              <span className="font-bold px-2 py-0.5 rounded bg-[#0A1E3D] text-[#F2BA1D]">
                                {story.category}
                              </span>
                              <span className="text-slate-500">{story.authorName}</span>
                            </div>
                            <h4 className="font-bold text-sm text-slate-900">{story.title}</h4>
                            <p className="text-xs text-slate-600 line-clamp-2">{story.content}</p>
                          </div>
                        </div>
                        <div className="px-4 py-2.5 border-t border-slate-200 bg-white flex items-center gap-2">
                          <button
                            type="button"
                            disabled={storyReactionBusyId === `${story.id}_heart`}
                            onClick={() => handleToggleStoryReaction(story, 'heart')}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold transition-colors ${
                              myReact?.heart
                                ? 'bg-rose-50 border-rose-300 text-rose-700'
                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            <Heart className={`w-3.5 h-3.5 ${myReact?.heart ? 'fill-rose-600 text-rose-600' : ''}`} />
                            <span className="font-mono-num">{story.heartCount || 0}</span>
                          </button>
                          <button
                            type="button"
                            disabled={storyReactionBusyId === `${story.id}_clap`}
                            onClick={() => handleToggleStoryReaction(story, 'clap')}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold transition-colors ${
                              myReact?.clap
                                ? 'bg-amber-50 border-amber-300 text-amber-800'
                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            <span>👏</span>
                            <span className="font-mono-num">{story.clapCount || 0}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* GRADES TAB */}
        {activeTab === 'grades' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#0A1E3D]">
                  {childName} — Baholar kundaligi
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Umumiy o‘rtacha ball: <strong>{gpa}</strong> · Jami {grades.length} ta baho
                </p>
              </div>
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white text-slate-900"
              >
                <option value="all">Barcha fanlar</option>
                {uniqueSubjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            {filteredGrades.length === 0 ? (
              <p className="text-sm text-slate-500 py-10 text-center">
                Tanlangan mezon bo‘yicha baholar topilmadi.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-3 pr-4">Sana</th>
                      <th className="py-3 pr-4">Fan</th>
                      <th className="py-3 pr-4">O‘qituvchi</th>
                      <th className="py-3 pr-4">Baho</th>
                      <th className="py-3">Izoh</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredGrades.map((g) => (
                      <tr key={g.id}>
                        <td className="py-3 pr-4 font-mono-num text-xs text-slate-600 whitespace-nowrap">
                          {g.date} ({g.lessonOrder}-dars)
                        </td>
                        <td className="py-3 pr-4 font-semibold text-slate-900">{g.subject}</td>
                        <td className="py-3 pr-4 text-slate-700">{g.teacherName}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`font-mono-num font-extrabold px-2.5 py-1 rounded-lg text-xs ${
                              g.score >= 4
                                ? 'bg-emerald-50 text-emerald-700'
                                : g.score === 3
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {g.score}
                          </span>
                        </td>
                        <td className="py-3 text-xs text-slate-600">{g.comment || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* HOMEWORK TAB */}
        {activeTab === 'homework' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#0A1E3D] flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-[#C69214]" />
                  {childName} — Uyga vazifalar va dars materiallari
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {childClassName} sinfi uchun berilgan vazifalar va o‘quvchining bajarish holati
                </p>
              </div>
              <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-100 text-[#0A1E3D] font-mono-num">
                Bajarilgan: {homeworks.length - pendingHomeworksCount} / {homeworks.length}
              </span>
            </div>

            {homeworks.length === 0 ? (
              <p className="text-sm text-slate-500 py-10 text-center">
                Hozircha sinfga uyga vazifa biriktirilmagan.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {homeworks.map((hw) => {
                  const status = getHomeworkStatus(hw.id);
                  const comp = completionByHomeworkId.get(hw.id);
                  return (
                    <div
                      key={hw.id}
                      className={`rounded-xl border p-4 space-y-2 ${
                        status === 'approved'
                          ? 'bg-emerald-50/30 border-emerald-200'
                          : status === 'submitted'
                            ? 'bg-blue-50/30 border-blue-200'
                            : status === 'revision_requested'
                              ? 'bg-red-50/30 border-red-200'
                              : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold px-2.5 py-0.5 rounded-lg bg-[#0A1E3D] text-[#F2BA1D]">
                          {hw.subject} {hw.lessonOrder ? `· ${hw.lessonOrder}-dars` : ''}
                        </span>
                        <span
                          className={`font-bold px-2.5 py-0.5 rounded-lg ${
                            status === 'approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : status === 'submitted'
                                ? 'bg-blue-100 text-blue-800'
                                : status === 'revision_requested'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {status === 'approved'
                            ? `Bajarildi ✓${comp?.coinsAwarded ? ` (+${comp.coinsAwarded} Coin)` : ''}`
                            : status === 'submitted'
                              ? 'Topshirildi'
                              : status === 'revision_requested'
                                ? 'Qayta ishlash'
                                : 'Kutilmoqda'}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">{hw.title}</h3>
                      <p className="text-xs text-slate-600 whitespace-pre-line">{hw.description}</p>
                      {typeof comp?.quizCorrectCount === 'number' && typeof comp?.quizTotalQuestions === 'number' && (
                        <p className="text-[11px] font-bold text-[#0A1E3D] bg-white border border-slate-200 rounded-lg px-2.5 py-1 inline-block font-mono-num">
                          Test natijasi: {comp.quizCorrectCount} / {comp.quizTotalQuestions}
                        </p>
                      )}
                      {comp?.teacherFeedback && (
                        <p className="text-[11px] text-slate-700 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                          <strong>Ustoz izohi:</strong> {comp.teacherFeedback}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
                        <span>Ustoz: {hw.teacherName}</span>
                        <span className="font-mono-num">Muddat: {hw.dueDate}</span>
                      </div>
                      {hw.materialUrl && (
                        <a
                          href={hw.materialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0A1E3D] hover:underline pt-1"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-[#C69214]" />
                          {hw.materialTitle || 'Dars materialini ochish'}
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ATTENDANCE TAB */}
        {activeTab === 'attendance' && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4">
                <p className="text-xs text-slate-500">Umumiy davomat</p>
                <p className="font-mono-num text-2xl font-extrabold text-[#0A1E3D] mt-1">
                  {attendanceSummary.rate}%
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-emerald-200 p-4">
                <p className="text-xs text-emerald-700 font-semibold">Kelgan</p>
                <p className="font-mono-num text-2xl font-extrabold text-emerald-700 mt-1">
                  {attendanceSummary.present}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-amber-200 p-4">
                <p className="text-xs text-amber-700 font-semibold">Sababli (uzrli)</p>
                <p className="font-mono-num text-2xl font-extrabold text-amber-700 mt-1">
                  {attendanceSummary.excused}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-red-200 p-4">
                <p className="text-xs text-red-700 font-semibold">Sababsiz qoldirgan</p>
                <p className="font-mono-num text-2xl font-extrabold text-red-700 mt-1">
                  {attendanceSummary.absent}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h3 className="text-base font-bold text-[#0A1E3D]">Kunlik davomat jurnali</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('excuses')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0A1E3D] text-[#F2BA1D] text-xs font-bold hover:bg-[#122e5c]"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Sabab bo‘yicha ma’lumotnoma yuborish
                </button>
              </div>

              {attendance.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  Hozircha kunlik davomat yozuvlari kiritilmagan.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                        <th className="py-3 pr-4">Sana</th>
                        <th className="py-3 pr-4">Holat</th>
                        <th className="py-3 pr-4">Mas’ul ustoz</th>
                        <th className="py-3">Izoh</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {attendance.map((rec) => (
                        <tr key={rec.id}>
                          <td className="py-3 pr-4 font-mono-num text-xs font-semibold text-slate-800">
                            {rec.date}
                          </td>
                          <td className="py-3 pr-4">
                            {rec.status === 'present' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Kelgan
                              </span>
                            ) : rec.status === 'excused' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 text-xs font-bold">
                                <Clock className="w-3.5 h-3.5" /> Sababli
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 text-red-700 text-xs font-bold">
                                <XCircle className="w-3.5 h-3.5" /> Sababsiz
                              </span>
                            )}
                          </td>
                          <td className="py-3 pr-4 text-xs text-slate-700">{rec.recordedByName}</td>
                          <td className="py-3 text-xs text-slate-600">{rec.note || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SCHEDULE TAB */}
        {activeTab === 'schedule' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#0A1E3D]">
                  {childClassName} — Haftalik dars jadvali
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kunni tanlab barcha dars vaqtlari va uy vazifalarini ko‘ring
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DAYS_OF_WEEK.map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => setSelectedDay(d.value)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                      selectedDay === d.value
                        ? 'bg-[#0A1E3D] text-[#F2BA1D]'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {schedules.filter((s) => s.dayOfWeek === selectedDay).length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Tanlangan kun uchun dars jadvali mavjud emas.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {schedules
                  .filter((s) => s.dayOfWeek === selectedDay)
                  .map((item) => (
                    <div
                      key={item.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <span className="w-8 h-8 rounded-xl bg-[#0A1E3D] text-[#F2BA1D] font-mono-num text-xs font-extrabold flex items-center justify-center shrink-0">
                          {item.lessonOrder}
                        </span>
                        <div>
                          <p className="font-bold text-slate-900">{item.subject}</p>
                          <p className="text-xs text-slate-500">
                            {item.teacherName} · Xona: {item.room}
                          </p>
                          {item.homework && (
                            <p className="text-xs text-blue-800 bg-blue-50 border border-blue-100 rounded-lg px-2.5 py-1 mt-1.5 inline-block">
                              Uy vazifasi: {item.homework}
                            </p>
                          )}
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-lg self-start sm:self-center">
                        {item.startTime} – {item.endTime}
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* ANNOUNCEMENTS TAB */}
        {activeTab === 'announcements' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#0A1E3D] flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-[#C69214]" />
                  Sinf rahbari e’lonlari ({childClassName})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ota-onalar majlislari, imtihonlar va sinf hayotiga oid muhim xabarlar
                </p>
              </div>
              <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 font-mono-num">
                Yangi: {unreadAnnouncementsCount} ta
              </span>
            </div>

            {classAnnouncements.length === 0 ? (
              <p className="text-sm text-slate-500 py-10 text-center">
                Hozircha sinf rahbari tomonidan e’lon yuborilmagan.
              </p>
            ) : (
              <div className="space-y-3">
                {classAnnouncements.map((ann) => {
                  const isRead = readAnnouncementIds.has(ann.id);
                  const isBusy = markingReadId === ann.id;
                  return (
                    <div
                      key={ann.id}
                      className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                        isRead
                          ? 'bg-slate-50/60 border-slate-200'
                          : 'bg-amber-50/60 border-amber-300'
                      }`}
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-bold px-2.5 py-0.5 rounded-lg bg-[#0A1E3D] text-[#F2BA1D]">
                            {ann.category}
                          </span>
                          <span className="text-slate-600 font-medium">
                            Sinf rahbari: {ann.teacherName}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-900">{ann.title}</h3>
                        <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                          {ann.message}
                        </p>
                      </div>

                      {isRead ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold shrink-0 self-start sm:self-center">
                          <Check className="w-3.5 h-3.5" /> Tanishdim (O‘qildi)
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={async () => {
                            setMarkingReadId(ann.id);
                            try {
                              await markClassAnnouncementReadByParent({
                                parent: profile,
                                announcement: ann,
                              });
                            } catch (err) {
                              setNotice({ type: 'error', text: formatFirestoreErrorUz(err) });
                            } finally {
                              setMarkingReadId(null);
                            }
                          }}
                          className="px-4 py-2 rounded-xl bg-[#0A1E3D] hover:bg-[#122e5c] text-[#F2BA1D] text-xs font-extrabold shrink-0 whitespace-nowrap self-start sm:self-center disabled:opacity-50"
                        >
                          {isBusy ? 'Saqlanmoqda...' : 'Tanishdim (O‘qildi)'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* STORIES TAB */}
        {activeTab === 'stories' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#0A1E3D] flex items-center gap-2">
                  <Camera className="w-5 h-5 text-[#C69214]" />
                  «Sinf hayoti» lentasi ({childClassName})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sinf va maktab hayotidagi tadbirlar, fotolar hamda o‘quvchilar yutuqlariga reaksiya bildiring
                </p>
              </div>
              <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-100 text-[#0A1E3D] font-mono-num">
                Jami: {classStories.length} ta post
              </span>
            </div>

            {classStories.length === 0 ? (
              <p className="text-sm text-slate-500 py-10 text-center">
                Hozircha sinf hayotidan postlar joylanmagan.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {classStories.map((story) => {
                  const myReact = reactionByStoryId.get(story.id);
                  return (
                    <div
                      key={story.id}
                      className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50/50 flex flex-col justify-between"
                    >
                      <div>
                        {story.imageUrl && (
                          <div className="aspect-[16/9] bg-slate-100 overflow-hidden">
                            <img
                              src={story.imageUrl}
                              alt={story.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="p-4 space-y-2">
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span className="font-bold px-2 py-0.5 rounded bg-[#0A1E3D] text-[#F2BA1D]">
                              {story.className}
                            </span>
                            <span className="font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                              {story.category}
                            </span>
                            <span className="text-slate-500">{story.authorName}</span>
                          </div>
                          <h3 className="font-bold text-sm text-slate-900">{story.title}</h3>
                          <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                            {story.content}
                          </p>
                        </div>
                      </div>
                      <div className="px-4 py-3 border-t border-slate-200 bg-white flex items-center gap-2.5">
                        <button
                          type="button"
                          disabled={storyReactionBusyId === `${story.id}_heart`}
                          onClick={() => handleToggleStoryReaction(story, 'heart')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                            myReact?.heart
                              ? 'bg-rose-50 border-rose-300 text-rose-700'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${myReact?.heart ? 'fill-rose-600 text-rose-600' : ''}`} />
                          <span>Yoqdi</span>
                          <span className="font-mono-num">{story.heartCount || 0}</span>
                        </button>
                        <button
                          type="button"
                          disabled={storyReactionBusyId === `${story.id}_clap`}
                          onClick={() => handleToggleStoryReaction(story, 'clap')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                            myReact?.clap
                              ? 'bg-amber-50 border-amber-300 text-amber-800'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <span>👏 Barakalla</span>
                          <span className="font-mono-num">{story.clapCount || 0}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* EXCUSES TAB */}
        {activeTab === 'excuses' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-[#0A1E3D] flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#C69214]" />
                  Sinf rahbariga ma’lumotnoma yuborish
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Farzandingiz dars qoldirish sababini (tibbiy spravka yoki oilaviy ariza) rasman
                  yuboring. Tasdiqlanganda davomat avtomatik «Sababli» deb belgilanadi.
                </p>
              </div>

              {notice && (
                <div
                  className={`p-3.5 rounded-xl border text-xs flex items-start gap-2 ${
                    notice.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-red-50 border-red-200 text-red-900'
                  }`}
                >
                  {notice.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <span>{notice.text}</span>
                </div>
              )}

              <form onSubmit={handleSubmitExcuse} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Boshlanish sanasi
                    </label>
                    <input
                      type="date"
                      required
                      value={dateFrom}
                      onChange={(e) => {
                        setDateFrom(e.target.value);
                        if (dateTo < e.target.value) setDateTo(e.target.value);
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tugash sanasi
                    </label>
                    <input
                      type="date"
                      required
                      min={dateFrom}
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sabab turi
                  </label>
                  <select
                    value={reasonCategory}
                    onChange={(e) => setReasonCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white"
                  >
                    {REASON_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Batafsil izoh / Ariza matni
                  </label>
                  <textarea
                    rows={4}
                    required
                    minLength={3}
                    maxLength={800}
                    value={reasonText}
                    onChange={(e) => setReasonText(e.target.value)}
                    placeholder="Masalan: Shamollash sababli shifokor ko‘rigida bo‘ldi, 2 kun uy sharoitida davolanadi..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tibbiy spravka / Hujjat raqami (ixtiyoriy)
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    value={attachmentNote}
                    onChange={(e) => setAttachmentNote(e.target.value)}
                    placeholder="Masalan: 18-oilaviy poliklinika №245-spravka"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingExcuse || !childStudentId}
                  className="w-full py-3 px-4 rounded-xl bg-[#0A1E3D] hover:bg-[#122e5c] text-[#F2BA1D] text-sm font-extrabold disabled:opacity-50 inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Send className="w-4 h-4" />
                  {submittingExcuse ? 'Yuborilmoqda...' : 'Sinf rahbariga yuborish'}
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
              <h3 className="text-base font-bold text-[#0A1E3D]">
                Yuborilgan ma’lumotnomalar tarixi ({excuses.length})
              </h3>
              {excuses.length === 0 ? (
                <p className="text-sm text-slate-500 py-10 text-center">
                  Hozircha ma’lumotnoma yuborilmagan.
                </p>
              ) : (
                <div className="space-y-3">
                  {excuses.map((ex) => (
                    <div
                      key={ex.id}
                      className="rounded-xl border border-slate-200 p-4 space-y-2 bg-slate-50/60"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num text-xs font-bold text-[#0A1E3D] bg-white border border-slate-200 px-2.5 py-1 rounded-lg">
                            {ex.dateFrom}
                            {ex.dateTo !== ex.dateFrom ? ` — ${ex.dateTo}` : ''}
                          </span>
                          <span className="text-xs font-bold text-slate-800">
                            {ex.reasonCategory}
                          </span>
                        </div>
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                            ex.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : ex.status === 'rejected'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {ex.status === 'approved'
                            ? 'Tasdiqlandi'
                            : ex.status === 'rejected'
                              ? 'Rad etildi'
                              : 'Ko‘rib chiqilmoqda'}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700">{ex.reasonText}</p>
                      {ex.attachmentNote && (
                        <p className="text-xs text-slate-500">Hujjat: {ex.attachmentNote}</p>
                      )}
                      {ex.teacherNote && (
                        <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-700">
                          <strong>Sinf rahbari javobi:</strong> {ex.teacherNote}
                          {ex.reviewedByName ? ` (${ex.reviewedByName})` : ''}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* NOTIFICATIONS TAB */}
        {activeTab === 'notifications' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#0A1E3D]">Bildirishnomalar</h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Hozircha bildirishnomalar yo‘q.
              </p>
            ) : (
              <div className="space-y-3">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-xl border p-4 flex items-start justify-between gap-4 ${
                      n.isRead ? 'bg-white border-slate-200' : 'bg-amber-50/60 border-amber-200'
                    }`}
                  >
                    <div>
                      <p className="font-bold text-sm text-slate-900">{n.title}</p>
                      <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                    </div>
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n)}
                        className="px-3 py-1.5 rounded-lg bg-[#0A1E3D] text-[#F2BA1D] text-xs font-bold shrink-0"
                      >
                        O‘qildi
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PROFILE TAB */}
        {activeTab === 'profile' && ownViewProfile && (
          <ProfilePanel
            currentUserAccount={profile}
            viewProfile={ownViewProfile}
            isOwnProfile={true}
            onProfileSaved={(updated) => {
              setOwnViewProfile((prev) =>
                prev
                  ? {
                      ...prev,
                      phone: updated.phone,
                      telegram: updated.telegram,
                      bio: updated.bio,
                      photoUrl: updated.photoUrl,
                    }
                  : prev
              );
            }}
          />
        )}
      </div>
    </Layout>
  );
};
