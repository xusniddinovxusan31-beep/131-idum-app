import React, { useEffect, useMemo, useState } from 'react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Bell,
  BookMarked,
  BookOpen,
  Calendar,
  CalendarCheck,
  CalendarPlus,
  Camera,
  CheckCircle2,
  CheckSquare,
  ClipboardList,
  Clock,
  Coins,
  Download,
  ExternalLink,
  FileCheck2,
  FilePenLine,
  FilePlus2,
  FileSpreadsheet,
  Flag,
  GraduationCap,
  Heart,
  History,
  Home,
  ImagePlus,
  LayoutGrid,
  LogOut,
  MailCheck,
  MapPin,
  Megaphone,
  MessageSquareWarning,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Table as TableIcon,
  Trash2,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import campusFallbackImg from '../../assets/images/school_campus_architecture_1795146728566.jpg';
import { Layout, NavItem } from '../../components/Layout';
import { LiveLessonTimerBanner } from '../../components/LiveLessonTimerBanner';
import { ProfilePanel } from '../../components/ProfilePanel';
import { GradeDistributionChart, SubjectAverageChart } from '../../components/SchoolCharts';
import { TeacherChatWorkspace } from '../../components/TeacherChatWorkspace';
import { TeacherLessonPlanBuilder } from '../../components/TeacherLessonPlanBuilder';
import { TeacherTestBuilder } from '../../components/TeacherTestBuilder';
import {
  ProfileLookupTarget,
  UserProfileModal,
  toOwnViewableProfile,
} from '../../components/UserProfileModal';
import { OperationType, auth, db, handleFirestoreError } from '../../firebase/config';
import {
  compressImageFileToDataUrl,
  createClassStoryByStaff,
  createConsultationSlotByTeacher,
  createHomeworkByTeacher,
  createOnlineTestByTeacher,
  deleteClassAnnouncementByTeacher,
  deleteClassStoryByStaff,
  deleteConsultationSlotByTeacher,
  deleteHomeworkByTeacher,
  deleteOnlineTestByTeacher,
  formatFirestoreErrorUz,
  markNotificationRead,
  recordBehaviorByTeacher,
  recordGradeByTeacher,
  refreshCurrentUserVerification,
  resolveAppealByStaff,
  resolveParentExcuseRequest,
  reviewHomeworkSubmissionByTeacher,
  saveDailyAttendanceRecords,
  saveLessonHomeworkByTeacher,
  sendClassAnnouncementByHomeroomTeacher,
  sendVerificationEmailToCurrentUser,
  signOutAccount,
} from '../../services/schoolService';
import {
  AnnouncementRead,
  AppealRecord,
  AttendanceRecord,
  AttendanceStatus,
  AuditLog,
  BehaviorLog,
  BehaviorSeverity,
  ChatReadState,
  ClassAnnouncement,
  ClassChatMessage,
  ClassStory,
  ConsultationBooking,
  ConsultationSlot,
  DAYS_OF_WEEK,
  DEFAULT_LESSON_TIMES,
  GradeRecord,
  HomeworkCompletion,
  HomeworkItem,
  HomeworkQuizQuestion,
  HomeroomChatMessage,
  LessonPlan,
  NotificationItem,
  OnlineTest,
  OnlineTestQuestion,
  OnlineTestSubmission,
  ParentExcuseRequest,
  ScheduleEntry,
  SchoolClass,
  SchoolEvent,
  StudentRoster,
  UserAccount,
} from '../../types/school';
import { exportToExcelCsv, exportToPrintablePdf } from '../../utils/exportUtils';

interface TeacherPortalProps {
  profile: UserAccount;
}

const getMillis = (ts?: { toMillis?: () => number }) => (ts?.toMillis ? ts.toMillis() : 0);

const formatTodayUzbek = () => {
  const now = new Date();
  const months = [
    'yanvar',
    'fevral',
    'mart',
    'aprel',
    'may',
    'iyun',
    'iyul',
    'avgust',
    'sentabr',
    'oktabr',
    'noyabr',
    'dekabr',
  ];
  const days = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
  return `${now.getDate()}-${months[now.getMonth()]}, ${days[now.getDay()]}`;
};

export const TeacherPortal: React.FC<TeacherPortalProps> = ({ profile }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [students, setStudents] = useState<StudentRoster[]>([]);
  const [schedules, setSchedules] = useState<ScheduleEntry[]>([]);
  const [grades, setGrades] = useState<GradeRecord[]>([]);
  const [behaviors, setBehaviors] = useState<BehaviorLog[]>([]);
  const [appeals, setAppeals] = useState<AppealRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [attendanceAuditLogs, setAttendanceAuditLogs] = useState<AuditLog[]>([]);
  const [excuseRequests, setExcuseRequests] = useState<ParentExcuseRequest[]>([]);
  const [events, setEvents] = useState<SchoolEvent[]>([]);
  const [homeworks, setHomeworks] = useState<HomeworkItem[]>([]);
  const [homeworkCompletions, setHomeworkCompletions] = useState<HomeworkCompletion[]>([]);
  const [onlineTests, setOnlineTests] = useState<OnlineTest[]>([]);
  const [testSubmissions, setTestSubmissions] = useState<OnlineTestSubmission[]>([]);
  const [classAnnouncements, setClassAnnouncements] = useState<ClassAnnouncement[]>([]);
  const [announcementReads, setAnnouncementReads] = useState<AnnouncementRead[]>([]);
  const [consultationSlots, setConsultationSlots] = useState<ConsultationSlot[]>([]);
  const [consultationBookings, setConsultationBookings] = useState<ConsultationBooking[]>([]);
  const [classStories, setClassStories] = useState<ClassStory[]>([]);
  const [homeroomChatMessages, setHomeroomChatMessages] = useState<HomeroomChatMessage[]>([]);
  const [classChatMessages, setClassChatMessages] = useState<ClassChatMessage[]>([]);
  const [chatReadStates, setChatReadStates] = useState<ChatReadState[]>([]);
  const [lessonPlans, setLessonPlans] = useState<LessonPlan[]>([]);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [gradingViewMode, setGradingViewMode] = useState<'list' | 'matrix'>('list');
  const [matrixSubjectFilter, setMatrixSubjectFilter] = useState<string>('current');
  const [attClassId, setAttClassId] = useState<string>('');
  const [attDate, setAttDate] = useState<string>(todayIso);
  const [studentSearch, setStudentSearch] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'red_flags' | 'zeros'>('all');
  const [scheduleView, setScheduleView] = useState<'weekly' | 'daily'>('weekly');
  const [selectedScheduleDay, setSelectedScheduleDay] = useState<number>(() => {
    const day = new Date().getDay();
    return day >= 1 && day <= 6 ? day : 1;
  });
  const [lessonDate, setLessonDate] = useState<string>(todayIso);
  const [lessonOrder, setLessonOrder] = useState<number>(1);
  const [subjectInput, setSubjectInput] = useState<string>(() => {
    const first = (profile.subject || '')
      .split(/[,;]+/)
      .map((s) => s.trim())
      .find(Boolean);
    return first || '';
  });

  // Homework & materials form state
  const createBlankHwQuestions = (count = 3): HomeworkQuizQuestion[] =>
    Array.from({ length: count }, () => ({
      question: '',
      options: ['', '', '', ''],
      correctIndex: 0,
    }));
  const [hwClassId, setHwClassId] = useState<string>('');
  const [hwSubject, setHwSubject] = useState<string>('');
  const [hwLessonOrder, setHwLessonOrder] = useState<number>(1);
  const [hwTitle, setHwTitle] = useState<string>('');
  const [hwDescription, setHwDescription] = useState<string>('');
  const [hwDueDate, setHwDueDate] = useState<string>(todayIso);
  const [hwMaterialTitle, setHwMaterialTitle] = useState<string>('');
  const [hwMaterialUrl, setHwMaterialUrl] = useState<string>('');
  const [hwIncludeQuiz, setHwIncludeQuiz] = useState<boolean>(false);
  const [hwQuizQuestions, setHwQuizQuestions] = useState<HomeworkQuizQuestion[]>(() =>
    createBlankHwQuestions(3)
  );
  const [hwFeedbackDraft, setHwFeedbackDraft] = useState<Record<string, string>>({});
  const [hwReviewBusyKey, setHwReviewBusyKey] = useState<string | null>(null);
  const [expandedHwId, setExpandedHwId] = useState<string | null>(null);

  // Quick lesson homework modal (opened directly from Dars jadvali or Baholash)
  const [lessonHwModal, setLessonHwModal] = useState<{
    classId: string;
    className: string;
    subject: string;
    lessonOrder: number;
    scheduleId?: string;
  } | null>(null);
  const [lessonHwText, setLessonHwText] = useState('');
  const [lessonHwDueDate, setLessonHwDueDate] = useState(todayIso);
  const [lessonHwMaterialTitle, setLessonHwMaterialTitle] = useState('');
  const [lessonHwMaterialUrl, setLessonHwMaterialUrl] = useState('');

  // Quick Online Tests builder state (5 initial questions, up to 10)
  const createBlankQuestions = (count = 5): OnlineTestQuestion[] =>
    Array.from({ length: count }, () => ({
      question: '',
      options: ['', '', '', ''],
      correctIndex: 0,
    }));
  const [testClassId, setTestClassId] = useState<string>('');
  const [testSubject, setTestSubject] = useState<string>('');
  const [testTitle, setTestTitle] = useState<string>('');
  const [testDescription, setTestDescription] = useState<string>('');
  const [testDuration, setTestDuration] = useState<number>(10);
  const [testCoinReward, setTestCoinReward] = useState<number>(20);
  const [testQuestions, setTestQuestions] = useState<OnlineTestQuestion[]>(() =>
    createBlankQuestions(5)
  );
  const [expandedTestId, setExpandedTestId] = useState<string | null>(null);

  // Homeroom class announcements state
  const [annClassId, setAnnClassId] = useState<string>('');
  const [annCategory, setAnnCategory] = useState<string>('Ota-onalar majlisi');
  const [annTitle, setAnnTitle] = useState<string>('');
  const [annMessage, setAnnMessage] = useState<string>('');
  const [expandedAnnId, setExpandedAnnId] = useState<string | null>(null);

  // Consultation / Support booking slots state
  const [slotSubject, setSlotSubject] = useState<string>('');
  const [slotDate, setSlotDate] = useState<string>(todayIso);
  const [slotStartTime, setSlotStartTime] = useState<string>('14:30');
  const [slotEndTime, setSlotEndTime] = useState<string>('15:15');
  const [slotRoom, setSlotRoom] = useState<string>('305');
  const [slotTopic, setSlotTopic] = useState<string>('');
  const [slotMaxCapacity, setSlotMaxCapacity] = useState<number>(5);
  const [expandedSlotId, setExpandedSlotId] = useState<string | null>(null);

  // Class Stories (Sinf hayoti) state
  const [storyClassId, setStoryClassId] = useState<string>('');
  const [storyCategory, setStoryCategory] = useState<ClassStory['category']>('Sinf hayoti');
  const [storyTitle, setStoryTitle] = useState<string>('');
  const [storyContent, setStoryContent] = useState<string>('');
  const [storyImageUrl, setStoryImageUrl] = useState<string>('');
  const [storyImageBusy, setStoryImageBusy] = useState<boolean>(false);

  // Daily Attendance draft & confirmation state (unmarked students start as null)
  const [attDraft, setAttDraft] = useState<
    Record<string, { status: AttendanceStatus | null; note: string }>
  >({});
  const [attWarningMsg, setAttWarningMsg] = useState<string | null>(null);
  const [attConfirmOpen, setAttConfirmOpen] = useState(false);

  // Grading modal state
  const [gradingStudent, setGradingStudent] = useState<StudentRoster | null>(null);
  const [selectedScore, setSelectedScore] = useState<number>(5);
  const [gradeComment, setGradeComment] = useState<string>('');

  // Behavior modal state
  const [behaviorStudent, setBehaviorStudent] = useState<StudentRoster | null>(null);
  const [severity, setSeverity] = useState<BehaviorSeverity>('warning');
  const [behaviorReason, setBehaviorReason] = useState<string>('');

  // Appeal resolution modal state
  const [resolvingAppeal, setResolvingAppeal] = useState<AppealRecord | null>(null);
  const [resolutionNote, setResolutionNote] = useState<string>('');
  const [revisedScore, setRevisedScore] = useState<number>(5);

  // Parent excuse review state
  const [excuseNotesDraft, setExcuseNotesDraft] = useState<Record<string, string>>({});
  const [excuseBusyId, setExcuseBusyId] = useState<string | null>(null);
  const [inspectingExcuse, setInspectingExcuse] = useState<ParentExcuseRequest | null>(null);

  // Event drawer & own profile modal
  const [selectedEvent, setSelectedEvent] = useState<SchoolEvent | null>(null);
  const [ownProfileModalOpen, setOwnProfileModalOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [emailVerifiedState, setEmailVerifiedState] = useState<boolean>(() =>
    Boolean(auth.currentUser?.emailVerified)
  );
  const [emailVerifyBusy, setEmailVerifyBusy] = useState(false);
  const [alertBanner, setAlertBanner] = useState<{ type: 'success' | 'warning'; text: string } | null>(null);
  const [profileLookup, setProfileLookup] = useState<ProfileLookupTarget | null>(null);

  useEffect(() => {
    const unsubs: (() => void)[] = [];
    let assignedClassesList: SchoolClass[] = [];
    let homeroomClassesList: SchoolClass[] = [];
    let assignedStudentsList: StudentRoster[] = [];
    let homeroomStudentsList: StudentRoster[] = [];

    const mergeClasses = () => {
      const byId = new Map<string, SchoolClass>();
      for (const c of [...assignedClassesList, ...homeroomClassesList]) {
        if (c.isActive) byId.set(c.id, c);
      }
      const merged = Array.from(byId.values()).sort(
        (a, b) => a.gradeLevel - b.gradeLevel || a.name.localeCompare(b.name)
      );
      setClasses(merged);
    };

    const mergeStudents = () => {
      const byUid = new Map<string, StudentRoster>();
      for (const s of [...assignedStudentsList, ...homeroomStudentsList]) {
        if (s.status === 'approved') byUid.set(s.uid, s);
      }
      const merged = Array.from(byUid.values()).sort(
        (a, b) =>
          (a.orderNumber ?? 9999) - (b.orderNumber ?? 9999) ||
          a.lastName.localeCompare(b.lastName) ||
          a.firstName.localeCompare(b.firstName)
      );
      setStudents(merged);
    };

    unsubs.push(
      onSnapshot(
        query(collection(db, 'classes'), where('teacherIds', 'array-contains', profile.uid)),
        (snap) => {
          assignedClassesList = snap.docs.map((d) => d.data() as SchoolClass);
          mergeClasses();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'classes')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'classes'), where('homeroomTeacherId', '==', profile.uid)),
        (snap) => {
          homeroomClassesList = snap.docs.map((d) => d.data() as SchoolClass);
          mergeClasses();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'classes')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'students_roster'), where('teacherIds', 'array-contains', profile.uid)),
        (snap) => {
          assignedStudentsList = snap.docs.map((d) => d.data() as StudentRoster);
          mergeStudents();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'students_roster')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'students_roster'), where('homeroomTeacherId', '==', profile.uid)),
        (snap) => {
          homeroomStudentsList = snap.docs.map((d) => d.data() as StudentRoster);
          mergeStudents();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'students_roster')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'schedules'), where('teacherId', '==', profile.uid)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as ScheduleEntry)
            .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.lessonOrder - b.lessonOrder);
          setSchedules(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'schedules')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'grades'), where('teacherId', '==', profile.uid)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as GradeRecord)
            .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
          setGrades(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'grades')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'behavior_logs'), where('teacherId', '==', profile.uid)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as BehaviorLog)
            .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
          setBehaviors(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'behavior_logs')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'appeals'), where('teacherId', '==', profile.uid)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as AppealRecord)
            .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
          setAppeals(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'appeals')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'notifications'), where('recipientId', '==', profile.uid)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as NotificationItem)
            .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
          setNotifications(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'attendance'), where('homeroomTeacherId', '==', profile.uid)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as AttendanceRecord)
            .sort((a, b) => b.date.localeCompare(a.date) || getMillis(b.updatedAt) - getMillis(a.updatedAt));
          setAttendanceRecords(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'attendance')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'audit_logs'), where('actorId', '==', profile.uid)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as AuditLog)
            .filter((l) => l.entityType === 'attendance')
            .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
          setAttendanceAuditLogs(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'audit_logs')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'parent_excuse_requests'), where('homeroomTeacherId', '==', profile.uid)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as ParentExcuseRequest)
            .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
          setExcuseRequests(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'parent_excuse_requests')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'events'), where('isPublished', '==', true)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as SchoolEvent)
            .sort((a, b) => a.date.localeCompare(b.date));
          setEvents(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'events')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'homeworks'), where('teacherId', '==', profile.uid)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as HomeworkItem)
            .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
          setHomeworks(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'homeworks')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'homework_completions'), where('teacherId', '==', profile.uid)),
        (snap) => {
          setHomeworkCompletions(snap.docs.map((d) => d.data() as HomeworkCompletion));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'homework_completions')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'online_tests'), where('teacherId', '==', profile.uid)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as OnlineTest)
            .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
          setOnlineTests(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'online_tests')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'test_submissions'), where('teacherId', '==', profile.uid)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as OnlineTestSubmission)
            .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
          setTestSubmissions(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'test_submissions')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'class_announcements'), where('teacherId', '==', profile.uid)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as ClassAnnouncement)
            .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
          setClassAnnouncements(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'class_announcements')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'announcement_reads'), where('teacherId', '==', profile.uid)),
        (snap) => {
          setAnnouncementReads(snap.docs.map((d) => d.data() as AnnouncementRead));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'announcement_reads')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'consultation_slots'), where('teacherId', '==', profile.uid)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as ConsultationSlot)
            .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
          setConsultationSlots(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'consultation_slots')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'consultation_bookings'), where('teacherId', '==', profile.uid)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as ConsultationBooking)
            .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
          setConsultationBookings(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'consultation_bookings')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'class_stories'), where('authorId', '==', profile.uid)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as ClassStory)
            .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
          setClassStories(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'class_stories')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'homeroom_chat_messages'), where('teacherId', '==', profile.uid)),
        (snap) =>
          setHomeroomChatMessages(
            snap.docs
              .map((d) => d.data() as HomeroomChatMessage)
              .sort((a, b) => getMillis(a.createdAt) - getMillis(b.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'homeroom_chat_messages')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'chat_read_states'), where('userId', '==', profile.uid)),
        (snap) => setChatReadStates(snap.docs.map((d) => d.data() as ChatReadState)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'chat_read_states')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'lesson_plans'), where('teacherId', '==', profile.uid), limit(100)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as LessonPlan)
            .sort((a, b) => getMillis(b.updatedAt) - getMillis(a.updatedAt));
          setLessonPlans(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'lesson_plans')
      )
    );

    return () => unsubs.forEach((u) => u());
  }, [profile.uid]);

  const homeroomClasses = useMemo(
    () => classes.filter((c) => c.homeroomTeacherId === profile.uid),
    [classes, profile.uid]
  );

  const homeroomClassIdsKey = useMemo(
    () => homeroomClasses.map((c) => c.id).join(','),
    [homeroomClasses]
  );

  useEffect(() => {
    if (!homeroomClassIdsKey) {
      setClassChatMessages([]);
      return;
    }
    const classIds = homeroomClassIdsKey.split(',').filter(Boolean);
    const byClass = new Map<string, ClassChatMessage[]>();
    const unsubs = classIds.map((cid) =>
      onSnapshot(
        query(collection(db, 'class_chat_messages'), where('classId', '==', cid)),
        (snap) => {
          byClass.set(
            cid,
            snap.docs.map((d) => d.data() as ClassChatMessage)
          );
          const merged: ClassChatMessage[] = [];
          byClass.forEach((arr) => merged.push(...arr));
          merged.sort((a, b) => getMillis(a.createdAt) - getMillis(b.createdAt));
          setClassChatMessages(merged);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'class_chat_messages')
      )
    );
    return () => unsubs.forEach((u) => u());
  }, [homeroomClassIdsKey]);

  const unreadChatCount = useMemo(() => {
    const readMap = new Map<string, number>();
    for (const st of chatReadStates) {
      readMap.set(st.channelKey, getMillis(st.lastReadAt) || getMillis(st.updatedAt));
    }

    let total = 0;
    const homeroomGrouped = new Map<string, HomeroomChatMessage[]>();
    for (const m of homeroomChatMessages) {
      const k = `${m.classId}_${m.studentId}`;
      const arr = homeroomGrouped.get(k) || [];
      arr.push(m);
      homeroomGrouped.set(k, arr);
    }
    homeroomGrouped.forEach((msgs, pairKey) => {
      const channelKey = `homeroom_${pairKey}`.slice(0, 80);
      const lastRead = readMap.get(channelKey) || 0;
      total += msgs.filter(
        (m) => m.senderId !== profile.uid && getMillis(m.createdAt) > lastRead
      ).length;
    });

    for (const hc of homeroomClasses) {
      const channelKey = `class_${hc.id}`.slice(0, 80);
      const lastRead = readMap.get(channelKey) || 0;
      total += classChatMessages.filter(
        (m) =>
          m.classId === hc.id &&
          m.senderId !== profile.uid &&
          getMillis(m.createdAt) > lastRead
      ).length;
    }
    return total;
  }, [chatReadStates, homeroomChatMessages, classChatMessages, homeroomClasses, profile.uid]);

  useEffect(() => {
    if (classes.length > 0 && !classes.some((c) => c.id === selectedClassId)) {
      setSelectedClassId(classes[0].id);
    }
    if (classes.length > 0 && !classes.some((c) => c.id === hwClassId)) {
      setHwClassId(classes[0].id);
    }
    if (classes.length > 0 && !classes.some((c) => c.id === testClassId)) {
      setTestClassId(classes[0].id);
    }
    if (classes.length > 0 && !classes.some((c) => c.id === storyClassId)) {
      setStoryClassId(homeroomClasses[0]?.id || classes[0].id);
    }
  }, [classes, homeroomClasses, selectedClassId, hwClassId, testClassId, storyClassId]);

  useEffect(() => {
    if (homeroomClasses.length > 0 && !homeroomClasses.some((c) => c.id === attClassId)) {
      setAttClassId(homeroomClasses[0].id);
    } else if (homeroomClasses.length === 0 && attClassId) {
      setAttClassId('');
    }
    if (homeroomClasses.length > 0 && !homeroomClasses.some((c) => c.id === annClassId)) {
      setAnnClassId(homeroomClasses[0].id);
    }
  }, [homeroomClasses, attClassId, annClassId]);

  const activeClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) || null,
    [classes, selectedClassId]
  );

  const selectedClassStudents = useMemo(
    () => students.filter((s) => s.classId === selectedClassId),
    [students, selectedClassId]
  );

  const duplicateClassNames = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of selectedClassStudents) {
      const key = `${s.lastName.trim().toLowerCase()}|${s.firstName.trim().toLowerCase()}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return counts;
  }, [selectedClassStudents]);

  const classStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return selectedClassStudents.filter(
      (s) =>
        !q ||
        `${s.lastName} ${s.firstName}`.toLowerCase().includes(q) ||
        String(s.orderNumber || '').includes(q)
    );
  }, [selectedClassStudents, studentSearch]);

  const teacherAssignedSubjects = useMemo(() => {
    const list: string[] = [];
    const seen = new Set<string>();
    const addSubject = (raw?: string) => {
      const clean = (raw || '').trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push(clean);
      }
    };

    schedules
      .filter((s) => s.classId === selectedClassId && s.isPublished !== false)
      .forEach((s) => addSubject(s.subject));

    if (profile.subject) {
      profile.subject
        .split(/[,;]+/)
        .map((part) => part.trim())
        .filter(Boolean)
        .forEach(addSubject);
    }

    schedules
      .filter((s) => s.isPublished !== false)
      .forEach((s) => addSubject(s.subject));

    return list;
  }, [profile.subject, schedules, selectedClassId]);

  useEffect(() => {
    if (teacherAssignedSubjects.length === 0) {
      if (subjectInput !== '') setSubjectInput('');
      return;
    }
    const matched = teacherAssignedSubjects.find(
      (s) => s.toLowerCase() === subjectInput.trim().toLowerCase()
    );
    if (!matched) {
      setSubjectInput(teacherAssignedSubjects[0]);
    } else if (matched !== subjectInput) {
      setSubjectInput(matched);
    }
    if (!hwSubject || !teacherAssignedSubjects.some((s) => s.toLowerCase() === hwSubject.toLowerCase())) {
      setHwSubject(teacherAssignedSubjects[0]);
    }
    if (!testSubject || !teacherAssignedSubjects.some((s) => s.toLowerCase() === testSubject.toLowerCase())) {
      setTestSubject(teacherAssignedSubjects[0]);
    }
    if (!slotSubject || !teacherAssignedSubjects.some((s) => s.toLowerCase() === slotSubject.toLowerCase())) {
      setSlotSubject(teacherAssignedSubjects[0]);
    }
  }, [teacherAssignedSubjects, subjectInput, hwSubject, testSubject, slotSubject]);

  // Elektron Jurnal (Matrix) computations for selectedClassStudents
  const matrixData = useMemo(() => {
    const targetSubj =
      matrixSubjectFilter === 'current' ? subjectInput.trim().toLowerCase() : '';
    const classGrades = grades.filter((g) => {
      if (g.classId !== selectedClassId) return false;
      if (targetSubj && (g.subject || '').trim().toLowerCase() !== targetSubj) return false;
      return true;
    });

    const dateSet = new Set<string>(classGrades.map((g) => g.date));
    if (lessonDate) dateSet.add(lessonDate);
    const dates = Array.from(dateSet).sort((a, b) => a.localeCompare(b));

    const byStudentDate = new Map<string, GradeRecord[]>();
    const byStudentAll = new Map<string, GradeRecord[]>();
    for (const g of classGrades) {
      const key = `${g.studentId}|${g.date}`;
      const list = byStudentDate.get(key) || [];
      list.push(g);
      byStudentDate.set(key, list);

      const allList = byStudentAll.get(g.studentId) || [];
      allList.push(g);
      byStudentAll.set(g.studentId, allList);
    }

    let lowGradeStudentsCount = 0;
    const rows = classStudents.map((s) => {
      const sGrades = byStudentAll.get(s.uid) || [];
      const count = sGrades.length;
      const sum = sGrades.reduce((acc, g) => acc + g.score, 0);
      const avg = count > 0 ? sum / count : 0;
      const quarterlyFinal =
        count === 0 ? null : avg >= 4.5 ? 5 : avg >= 3.5 ? 4 : avg >= 2.5 ? 3 : 2;
      const isLowCount = count < 3;
      if (isLowCount) lowGradeStudentsCount += 1;
      return {
        student: s,
        count,
        avg,
        quarterlyFinal,
        isLowCount,
      };
    });

    return { dates, byStudentDate, rows, lowGradeStudentsCount };
  }, [grades, selectedClassId, subjectInput, matrixSubjectFilter, lessonDate, classStudents]);

  const currentLessonGradeByStudent = useMemo(() => {
    const map = new Map<string, GradeRecord>();
    for (const g of grades) {
      if (g.date === lessonDate && Number(g.lessonOrder) === Number(lessonOrder)) {
        if (!map.has(g.studentId)) {
          map.set(g.studentId, g);
        }
      }
    }
    return map;
  }, [grades, lessonDate, lessonOrder]);

  const gradingStudentDuplicate = useMemo(
    () => (gradingStudent ? currentLessonGradeByStudent.get(gradingStudent.uid) || null : null),
    [gradingStudent, currentLessonGradeByStudent]
  );

  const unreadNotifs = useMemo(() => notifications.filter((n) => !n.isRead).length, [notifications]);
  const pendingAppeals = useMemo(() => appeals.filter((a) => a.status === 'pending'), [appeals]);
  const avgGivenScore = useMemo(() => {
    if (grades.length === 0) return '0.00';
    return (grades.reduce((acc, g) => acc + g.score, 0) / grades.length).toFixed(2);
  }, [grades]);

  const redFlagsCount = useMemo(
    () => behaviors.filter((b) => b.severity === 'red_flag').length,
    [behaviors]
  );

  const behaviorBreakdown = useMemo(() => {
    let redFlags = 0;
    let warnings = 0;
    let positive = 0;
    for (const b of behaviors) {
      if (b.severity === 'red_flag') redFlags += 1;
      else if (b.severity === 'warning') warnings += 1;
      else positive += 1;
    }
    return { redFlags, warnings, positive };
  }, [behaviors]);

  const scoreCounts = useMemo(() => {
    const counts = { s5: 0, s4: 0, s3: 0, s12: 0, s0: 0 };
    for (const g of grades) {
      if (g.score === 5) counts.s5 += 1;
      else if (g.score === 4) counts.s4 += 1;
      else if (g.score === 3) counts.s3 += 1;
      else if (g.score === 0) counts.s0 += 1;
      else counts.s12 += 1;
    }
    return counts;
  }, [grades]);

  // Today's schedule
  const todayJsDay = new Date().getDay();
  const isSundayToday = todayJsDay === 0;
  const todaySchedules = useMemo(() => {
    if (isSundayToday) return [];
    return schedules
      .filter((s) => s.dayOfWeek === todayJsDay && s.isPublished !== false)
      .sort((a, b) => a.lessonOrder - b.lessonOrder);
  }, [schedules, todayJsDay, isSundayToday]);

  const activeAttClass = useMemo(
    () => homeroomClasses.find((c) => c.id === attClassId) || null,
    [homeroomClasses, attClassId]
  );

  const attClassStudents = useMemo(
    () => students.filter((s) => s.classId === attClassId),
    [students, attClassId]
  );

  const homeroomDailyRecords = useMemo(() => {
    const allowedClassIds = new Set(homeroomClasses.map((c) => c.id));
    return attendanceRecords.filter(
      (r) => allowedClassIds.has(r.classId) && r.id === `${r.date}_${r.studentId}`
    );
  }, [attendanceRecords, homeroomClasses]);

  const todayHomeroomOverview = useMemo(() => {
    const todayRecs = homeroomDailyRecords.filter((r) => r.date === todayIso);
    let present = 0;
    let absent = 0;
    let excused = 0;
    for (const r of todayRecs) {
      if (r.status === 'present') present += 1;
      else if (r.status === 'absent') absent += 1;
      else excused += 1;
    }
    const homeroomStudentsTotal = students.filter((s) =>
      homeroomClasses.some((c) => c.id === s.classId)
    ).length;
    return {
      present,
      absent,
      excused,
      markedCount: todayRecs.length,
      homeroomStudentsTotal,
      rate: todayRecs.length > 0 ? Math.round(((present + excused) / todayRecs.length) * 100) : 0,
    };
  }, [homeroomDailyRecords, todayIso, students, homeroomClasses]);

  const savedDatesSummary = useMemo(() => {
    const groups = new Map<
      string,
      {
        key: string;
        date: string;
        classId: string;
        className: string;
        present: number;
        absent: number;
        excused: number;
        total: number;
        recordedByName: string;
      }
    >();
    for (const r of homeroomDailyRecords) {
      const key = `${r.date}_${r.classId}`;
      const cur = groups.get(key) || {
        key,
        date: r.date,
        classId: r.classId,
        className: r.className,
        present: 0,
        absent: 0,
        excused: 0,
        total: 0,
        recordedByName: r.recordedByName,
      };
      cur.total += 1;
      if (r.status === 'present') cur.present += 1;
      else if (r.status === 'absent') cur.absent += 1;
      else cur.excused += 1;
      groups.set(key, cur);
    }
    return Array.from(groups.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [homeroomDailyRecords]);

  useEffect(() => {
    const next: Record<string, { status: AttendanceStatus | null; note: string }> = {};
    for (const s of attClassStudents) {
      const dailyId = `${attDate}_${s.uid}`;
      const existing = attendanceRecords.find((r) => r.id === dailyId);
      next[s.uid] = {
        status: existing ? existing.status : null,
        note: existing?.note || '',
      };
    }
    setAttDraft(next);
    setAttWarningMsg(null);
  }, [attClassStudents, attendanceRecords, attDate, attClassId]);

  const attExistingSavedCount = useMemo(
    () =>
      attClassStudents.filter((s) =>
        attendanceRecords.some((r) => r.id === `${attDate}_${s.uid}`)
      ).length,
    [attClassStudents, attendanceRecords, attDate]
  );

  const unmarkedAttStudents = useMemo(
    () => attClassStudents.filter((s) => !attDraft[s.uid]?.status),
    [attClassStudents, attDraft]
  );

  const attSummary = useMemo(() => {
    let present = 0;
    let absent = 0;
    let excused = 0;
    let unmarked = 0;
    for (const s of attClassStudents) {
      const st = attDraft[s.uid]?.status;
      if (st === 'present') present += 1;
      else if (st === 'absent') absent += 1;
      else if (st === 'excused') excused += 1;
      else unmarked += 1;
    }
    return { present, absent, excused, unmarked, total: attClassStudents.length };
  }, [attClassStudents, attDraft]);

  const liveSelectedEvent = useMemo(() => {
    if (!selectedEvent) return null;
    return events.find((e) => e.id === selectedEvent.id) || selectedEvent;
  }, [events, selectedEvent]);

  const pendingExcuseRequests = useMemo(
    () => excuseRequests.filter((r) => r.status === 'pending'),
    [excuseRequests]
  );

  const pendingHwReviewCount = useMemo(
    () => homeworkCompletions.filter((c) => c.status === 'submitted').length,
    [homeworkCompletions]
  );

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Bosh sahifa', icon: Home },
    { id: 'grading', label: 'Sinflar va baholash', icon: ClipboardList },
    {
      id: 'attendance',
      label: 'Davomat',
      icon: CalendarCheck,
      badgeCount: pendingExcuseRequests.length,
    },
    {
      id: 'homework',
      label: 'Uyga vazifa va materiallar',
      icon: BookOpen,
      badgeCount: pendingHwReviewCount,
    },
    { id: 'tests', label: 'Tezkor testlar', icon: CheckSquare },
    { id: 'lesson_plans', label: 'Dars ishlanmasi', icon: BookMarked },
    { id: 'test_builder', label: 'Test tuzuvchi', icon: FilePenLine },
    { id: 'consultations', label: 'Qo‘shimcha darslar', icon: CalendarPlus },
    { id: 'stories', label: 'Sinf hayoti', icon: Camera },
    { id: 'announcements', label: 'Sinf e’lonlari', icon: Megaphone },
    { id: 'history', label: 'Baho va belgilar tarixi', icon: History },
    { id: 'appeals', label: 'E’tirozlar', icon: MessageSquareWarning, badgeCount: pendingAppeals.length },
    { id: 'schedule', label: 'Dars jadvali', icon: Calendar },
    { id: 'events', label: 'Tadbirlar', icon: Sparkles },
    { id: 'notifications', label: 'Bildirishnomalar', icon: Bell, badgeCount: unreadNotifs },
    { id: 'profile', label: 'Profil', icon: UserIcon },
    { id: 'logout', label: 'Chiqish', icon: LogOut },
  ];

  const showBanner = (type: 'success' | 'warning', text: string) => {
    setAlertBanner({ type, text });
    setTimeout(() => setAlertBanner(null), 6000);
  };

  const openGradingForLesson = (lesson: ScheduleEntry) => {
    if (classes.some((c) => c.id === lesson.classId)) {
      setSelectedClassId(lesson.classId);
    }
    setSubjectInput(lesson.subject || teacherAssignedSubjects[0] || '');
    setLessonOrder(lesson.lessonOrder || 1);
    setLessonDate(todayIso);
    setActiveTab('grading');
  };

  const handleRequestSaveAttendance = () => {
    if (!activeAttClass || attClassStudents.length === 0) return;
    if (unmarkedAttStudents.length > 0) {
      const previewNames = unmarkedAttStudents
        .slice(0, 5)
        .map((s) => `${s.lastName} ${s.firstName}`)
        .join(', ');
      const rest = unmarkedAttStudents.length > 5 ? ` va yana ${unmarkedAttStudents.length - 5} nafar` : '';
      setAttWarningMsg(
        `Diqqat! ${unmarkedAttStudents.length} nafar o‘quvchining davomat holati belgilanmagan (${previewNames}${rest}). Saqlashdan oldin barcha o‘quvchilarni belgilang.`
      );
      return;
    }
    setAttWarningMsg(null);
    setAttConfirmOpen(true);
  };

  const handleConfirmSaveAttendance = async () => {
    if (!activeAttClass || attClassStudents.length === 0 || unmarkedAttStudents.length > 0) return;
    setSubmitting(true);
    try {
      await saveDailyAttendanceRecords({
        actor: profile,
        schoolClass: activeAttClass,
        date: attDate,
        entries: attClassStudents.map((s) => ({
          student: s,
          status: attDraft[s.uid]?.status as AttendanceStatus,
          note: attDraft[s.uid]?.note || '',
        })),
      });
      setAttConfirmOpen(false);
      showBanner('success', 'Davomat muvaffaqiyatli saqlandi');
    } catch (err) {
      setAttConfirmOpen(false);
      showBanner('warning', formatFirestoreErrorUz(err, 'Davomatni saqlashda xatolik yuz berdi.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingStudent || !activeClass) return;
    const chosenSubject = subjectInput.trim();
    if (!chosenSubject || !teacherAssignedSubjects.some((s) => s.toLowerCase() === chosenSubject.toLowerCase())) {
      showBanner('warning', 'Iltimos, o‘zingizga biriktirilgan fanlardan birini tanlang.');
      return;
    }
    const existingGrade = currentLessonGradeByStudent.get(gradingStudent.uid);
    if (existingGrade) {
      showBanner(
        'warning',
        `${gradingStudent.lastName} ${gradingStudent.firstName} uchun ${lessonDate} sanasi va ${lessonOrder}-dars tartibida allaqachon ${existingGrade.score} ball (${existingGrade.subject}) saqlangan. Dublikat baho saqlab bo‘lmaydi.`
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await recordGradeByTeacher({
        teacher: profile,
        student: gradingStudent,
        schoolClass: activeClass,
        subject: chosenSubject,
        score: selectedScore,
        date: lessonDate,
        lessonOrder,
        comment: gradeComment,
      });
      setGradingStudent(null);
      setGradeComment('');
      if (res.zeroStreakTriggered) {
        showBanner(
          'warning',
          `${gradingStudent.firstName} ${gradingStudent.lastName} ketma-ket 3 ta 0 ball oldi. Sinf rahbariga bildirishnoma yuborildi!`
        );
      } else {
        showBanner(
          'success',
          `${gradingStudent.firstName} ${gradingStudent.lastName} uchun ${selectedScore} ball saqlandi.`
        );
      }
    } catch (err) {
      showBanner('warning', formatFirestoreErrorUz(err, 'Bahoni saqlashda xatolik yuz berdi.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickZero = async (student: StudentRoster) => {
    if (!activeClass) return;
    const chosenSubject = subjectInput.trim();
    if (!chosenSubject || !teacherAssignedSubjects.some((s) => s.toLowerCase() === chosenSubject.toLowerCase())) {
      showBanner('warning', 'Iltimos, o‘zingizga biriktirilgan fanlardan birini tanlang.');
      return;
    }
    const existingGrade = currentLessonGradeByStudent.get(student.uid);
    if (existingGrade) {
      showBanner(
        'warning',
        `${student.lastName} ${student.firstName} uchun ${lessonDate} sanasi va ${lessonOrder}-dars tartibida allaqachon ${existingGrade.score} ball (${existingGrade.subject}) saqlangan. Dublikat baho qo‘yish cheklangan.`
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await recordGradeByTeacher({
        teacher: profile,
        student,
        schoolClass: activeClass,
        subject: chosenSubject,
        score: 0,
        date: lessonDate,
        lessonOrder,
        comment: 'Darsda ishtirok etmadi',
      });
      if (res.zeroStreakTriggered) {
        showBanner(
          'warning',
          `${student.firstName} ${student.lastName} ketma-ket 3 marta 0 ball oldi. Sinf rahbariga ogohlantirish yuborildi!`
        );
      } else {
        showBanner('success', `${student.firstName} ${student.lastName} ga 0 ball qo‘yildi.`);
      }
    } catch (err) {
      showBanner('warning', formatFirestoreErrorUz(err, '0 ball saqlashda xatolik yuz berdi.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveBehavior = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!behaviorStudent || !activeClass || behaviorReason.trim().length < 2) return;
    setSubmitting(true);
    try {
      const res = await recordBehaviorByTeacher({
        teacher: profile,
        student: behaviorStudent,
        schoolClass: activeClass,
        severity,
        reason: behaviorReason,
        date: lessonDate,
      });
      setBehaviorStudent(null);
      setBehaviorReason('');
      if (res.psychologistNotified) {
        showBanner(
          'warning',
          `${behaviorStudent.firstName} ${behaviorStudent.lastName} 3+ qizil belgi oldi. Maktab mas’uli / psixologga tekshiruv uchun yuborildi!`
        );
      } else {
        showBanner('success', `${behaviorStudent.firstName} ${behaviorStudent.lastName} xulq-atvor yozuvi saqlandi.`);
      }
    } catch (err) {
      showBanner('warning', formatFirestoreErrorUz(err, 'Xulq-atvor yozuvini saqlashda xatolik yuz berdi.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolveAppeal = async (decision: 'approved' | 'rejected') => {
    if (!resolvingAppeal || !resolutionNote.trim()) return;
    setSubmitting(true);
    try {
      await resolveAppealByStaff({
        resolver: profile,
        appeal: resolvingAppeal,
        decision,
        resolutionNote: resolutionNote.trim(),
        revisedScore:
          decision === 'approved' && resolvingAppeal.targetType === 'grade'
            ? revisedScore
            : undefined,
      });
      setResolvingAppeal(null);
      setResolutionNote('');
      showBanner('success', "E'tiroz ko'rib chiqildi va o'quvchiga xabar yuborildi.");
    } catch (err) {
      showBanner('warning', formatFirestoreErrorUz(err, "E'tirozni ko'rib chiqishda xatolik yuz berdi."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolveExcuse = async (
    req: ParentExcuseRequest,
    decision: 'approved' | 'rejected'
  ) => {
    setExcuseBusyId(req.id);
    try {
      await resolveParentExcuseRequest({
        reviewer: profile,
        request: req,
        decision,
        teacherNote: (excuseNotesDraft[req.id] || '').trim() || undefined,
        markAttendanceExcused: decision === 'approved',
      });
      if (decision === 'approved') {
        setAttDraft((prev) => ({
          ...prev,
          [req.studentId]: {
            status: 'excused',
            note: prev[req.studentId]?.note || `${req.reasonCategory} (tasdiqlandi)`,
          },
        }));
      }
      setInspectingExcuse(null);
      showBanner(
        'success',
        decision === 'approved'
          ? `${req.studentName} uchun ma’lumotnoma tasdiqlandi va davomat «Sababli» qilib belgilandi.`
          : `${req.studentName} bo‘yicha ma’lumotnoma rad etildi.`
      );
    } catch (err) {
      showBanner(
        'warning',
        formatFirestoreErrorUz(err, 'Ma’lumotnomani ko‘rib chiqishda xatolik yuz berdi.')
      );
    } finally {
      setExcuseBusyId(null);
    }
  };

  const handleCreateHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetCls = classes.find((c) => c.id === hwClassId);
    if (!targetCls || !hwSubject.trim()) {
      showBanner('warning', 'Sinf va fanni tanlang.');
      return;
    }
    setSubmitting(true);
    try {
      await createHomeworkByTeacher({
        teacher: profile,
        schoolClass: targetCls,
        subject: hwSubject.trim(),
        lessonOrder: hwLessonOrder,
        title: hwTitle,
        description: hwDescription,
        dueDate: hwDueDate,
        materialTitle: hwMaterialTitle,
        materialUrl: hwMaterialUrl,
        questions: hwIncludeQuiz ? hwQuizQuestions : undefined,
        coinReward: 10,
      });
      setHwTitle('');
      setHwDescription('');
      setHwMaterialTitle('');
      setHwMaterialUrl('');
      setHwIncludeQuiz(false);
      setHwQuizQuestions(createBlankHwQuestions(3));
      showBanner(
        'success',
        hwIncludeQuiz
          ? `${targetCls.name} sinfiga avto-testli (+10 Coin) uyga vazifa yuborildi.`
          : `${targetCls.name} sinfiga uyga vazifa va dars materiali yuborildi.`
      );
    } catch (err) {
      showBanner('warning', formatFirestoreErrorUz(err, 'Uyga vazifani saqlashda xatolik.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewHomework = async (params: {
    homework: HomeworkItem;
    completion?: HomeworkCompletion;
    student: StudentRoster;
    decision: 'approved' | 'revision_requested';
  }) => {
    const busyKey = `${params.homework.id}_${params.student.uid}`;
    setHwReviewBusyKey(busyKey);
    try {
      await reviewHomeworkSubmissionByTeacher({
        teacher: profile,
        homework: params.homework,
        studentId: params.student.uid,
        studentName: `${params.student.lastName} ${params.student.firstName}`.trim(),
        decision: params.decision,
        feedback: hwFeedbackDraft[busyKey] || '',
      });
      setHwFeedbackDraft((prev) => ({ ...prev, [busyKey]: '' }));
      showBanner(
        'success',
        params.decision === 'approved'
          ? `${params.student.lastName} ${params.student.firstName} vazifasi qabul qilindi (+${params.homework.coinReward || 10} IDUM Coin).`
          : `${params.student.lastName} ${params.student.firstName} ga qayta ishlash so‘rovi yuborildi.`
      );
    } catch (err) {
      showBanner('warning', formatFirestoreErrorUz(err, 'Vazifani baholashda xatolik yuz berdi.'));
    } finally {
      setHwReviewBusyKey(null);
    }
  };

  const handleCreateConsultationSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotSubject.trim()) {
      showBanner('warning', 'Qo‘shimcha dars uchun fanni tanlang.');
      return;
    }
    setSubmitting(true);
    try {
      await createConsultationSlotByTeacher({
        teacher: profile,
        subject: slotSubject.trim(),
        date: slotDate,
        startTime: slotStartTime,
        endTime: slotEndTime,
        room: slotRoom,
        topic: slotTopic,
        maxCapacity: slotMaxCapacity,
      });
      setSlotTopic('');
      showBanner('success', 'Qo‘shimcha dars / konsultatsiya sloti e’lon qilindi.');
    } catch (err) {
      showBanner('warning', formatFirestoreErrorUz(err, 'Konsultatsiya slotini saqlashda xatolik.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConsultationSlot = async (slot: ConsultationSlot) => {
    try {
      await deleteConsultationSlotByTeacher(profile, slot);
      showBanner('success', 'Qo‘shimcha dars sloti o‘chirildi.');
    } catch (err) {
      showBanner('warning', formatFirestoreErrorUz(err, 'Slotni o‘chirishda xatolik.'));
    }
  };

  const handleStoryImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showBanner('warning', 'Faqat rasm faylini (JPG, PNG, WEBP) tanlang.');
      return;
    }
    setStoryImageBusy(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      setStoryImageUrl(dataUrl);
      showBanner('success', 'Rasm yuklandi va siqildi.');
    } catch (err) {
      showBanner('warning', formatFirestoreErrorUz(err, 'Rasmni qayta ishlashda xatolik.'));
    } finally {
      setStoryImageBusy(false);
    }
  };

  const handleCreateClassStory = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetCls = classes.find((c) => c.id === storyClassId);
    if (!targetCls) {
      showBanner('warning', 'Iltimos, sinfni tanlang.');
      return;
    }
    setSubmitting(true);
    try {
      await createClassStoryByStaff({
        author: profile,
        classId: targetCls.id,
        className: targetCls.name,
        title: storyTitle,
        content: storyContent,
        category: storyCategory,
        imageUrl: storyImageUrl,
      });
      setStoryTitle('');
      setStoryContent('');
      setStoryImageUrl('');
      showBanner('success', `${targetCls.name} sinf hayoti lentasiga yangi xabar joylandi.`);
    } catch (err) {
      showBanner('warning', formatFirestoreErrorUz(err, 'Postni joylashda xatolik yuz berdi.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClassStory = async (story: ClassStory) => {
    try {
      await deleteClassStoryByStaff(profile, story);
      showBanner('success', 'Sinf hayoti posti o‘chirildi.');
    } catch (err) {
      showBanner('warning', formatFirestoreErrorUz(err, 'Postni o‘chirishda xatolik.'));
    }
  };

  const openLessonHomeworkModal = (params: {
    classId: string;
    className: string;
    subject: string;
    lessonOrder: number;
    scheduleId?: string;
    initialHomework?: string;
  }) => {
    const matchedSchedule = params.scheduleId
      ? schedules.find((s) => s.id === params.scheduleId)
      : schedules.find(
          (s) =>
            s.classId === params.classId &&
            s.subject.trim().toLowerCase() === params.subject.trim().toLowerCase() &&
            s.lessonOrder === params.lessonOrder
        );
    const matchedHw = homeworks.find(
      (h) =>
        h.classId === params.classId &&
        h.subject.trim().toLowerCase() === params.subject.trim().toLowerCase() &&
        (!h.lessonOrder || h.lessonOrder === params.lessonOrder)
    );
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

    setLessonHwModal({
      classId: params.classId,
      className: params.className,
      subject: params.subject,
      lessonOrder: params.lessonOrder,
      scheduleId: params.scheduleId || matchedSchedule?.id,
    });
    setLessonHwText(
      params.initialHomework || matchedSchedule?.homework || matchedHw?.description || ''
    );
    setLessonHwDueDate(matchedHw?.dueDate || tomorrow);
    setLessonHwMaterialTitle(matchedHw?.materialTitle || '');
    setLessonHwMaterialUrl(matchedHw?.materialUrl || '');
  };

  const handleSaveLessonHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonHwModal) return;
    const targetCls = classes.find((c) => c.id === lessonHwModal.classId);
    if (!targetCls) {
      showBanner('warning', 'Tanlangan sinf topilmadi.');
      return;
    }
    setSubmitting(true);
    try {
      await saveLessonHomeworkByTeacher({
        teacher: profile,
        schoolClass: targetCls,
        subject: lessonHwModal.subject,
        lessonOrder: lessonHwModal.lessonOrder,
        scheduleId: lessonHwModal.scheduleId,
        homeworkText: lessonHwText,
        dueDate: lessonHwDueDate,
        materialTitle: lessonHwMaterialTitle,
        materialUrl: lessonHwMaterialUrl,
      });
      const savedClass = lessonHwModal.className;
      const savedOrder = lessonHwModal.lessonOrder;
      const savedSubj = lessonHwModal.subject;
      setLessonHwModal(null);
      showBanner(
        'success',
        `${savedClass} · ${savedOrder}-dars (${savedSubj}) uchun uyga vazifa saqlandi va o‘quvchi dars jadvaliga qo‘shildi.`
      );
    } catch (err) {
      showBanner('warning', formatFirestoreErrorUz(err, 'Uyga vazifani saqlashda xatolik.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateOnlineTest = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetCls = classes.find((c) => c.id === testClassId);
    if (!targetCls || !testSubject.trim()) {
      showBanner('warning', 'Test uchun sinf va fanni tanlang.');
      return;
    }
    setSubmitting(true);
    try {
      await createOnlineTestByTeacher({
        teacher: profile,
        schoolClass: targetCls,
        subject: testSubject.trim(),
        title: testTitle,
        description: testDescription,
        durationMinutes: testDuration,
        coinReward: testCoinReward,
        questions: testQuestions,
      });
      setTestTitle('');
      setTestDescription('');
      setTestQuestions(createBlankQuestions(5));
      showBanner('success', `${targetCls.name} sinfiga tezkor onlayn test yuborildi.`);
    } catch (err) {
      showBanner('warning', formatFirestoreErrorUz(err, 'Onlayn testni yaratishda xatolik.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendClassAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetCls = homeroomClasses.find((c) => c.id === annClassId);
    if (!targetCls) {
      showBanner('warning', 'Faqat sinf rahbari o‘z sinfi ota-onalariga e’lon yubora oladi.');
      return;
    }
    setSubmitting(true);
    try {
      await sendClassAnnouncementByHomeroomTeacher({
        teacher: profile,
        schoolClass: targetCls,
        category: annCategory,
        title: annTitle,
        message: annMessage,
      });
      setAnnTitle('');
      setAnnMessage('');
      showBanner('success', `${targetCls.name} sinfi ota-onalariga e’lon yuborildi.`);
    } catch (err) {
      showBanner('warning', formatFirestoreErrorUz(err, 'E’lonni yuborishda xatolik.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportMatrix = (format: 'csv' | 'pdf') => {
    if (!activeClass || matrixData.rows.length === 0) return;
    const headers = [
      '№',
      'O‘quvchi',
      ...matrixData.dates.map((d) => d.slice(5)),
      'Baholar soni',
      'O‘rtacha',
      'Choraklik',
    ];
    const rows = matrixData.rows.map((r, idx) => {
      const cells = matrixData.dates.map((d) => {
        const list = matrixData.byStudentDate.get(`${r.student.uid}|${d}`) || [];
        return list.length > 0 ? list.map((g) => g.score).join(', ') : '—';
      });
      return [
        r.student.orderNumber ?? idx + 1,
        `${r.student.lastName} ${r.student.firstName}`,
        ...cells,
        r.count,
        r.count > 0 ? r.avg.toFixed(2) : '—',
        r.quarterlyFinal ?? '—',
      ];
    });
    const subjName = matrixSubjectFilter === 'current' ? subjectInput || 'Fan' : 'Barcha fanlar';
    if (format === 'csv') {
      exportToExcelCsv(`131-idum-jurnal-${activeClass.name}-${subjName}`, headers, rows);
    } else {
      exportToPrintablePdf({
        title: `Elektron jurnal (Matritsa) — ${activeClass.name}`,
        subtitle: `${subjName} · O‘qituvchi: ${profile.firstName} ${profile.lastName}`,
        metaRows: [
          { label: 'Sinf', value: activeClass.name },
          { label: 'Fan', value: subjName },
          { label: 'O‘quvchilar', value: `${matrixData.rows.length} nafar` },
        ],
        headers,
        rows,
      });
    }
  };

  const attendanceStatusLabel = (st: AttendanceStatus | null | undefined) => {
    if (st === 'present') return 'Keldi';
    if (st === 'absent') return 'Kelmadi';
    if (st === 'excused') return 'Sababli';
    return 'Belgilanmagan';
  };

  const handleExportTeacherAttendance = (format: 'csv' | 'pdf') => {
    if (!activeAttClass || attClassStudents.length === 0) return;
    const headers = ['№', 'O‘quvchi', 'Sinf', 'Sana', 'Holat', 'Izoh'];
    const rows = attClassStudents.map((s, idx) => {
      const entry = attDraft[s.uid];
      return [
        s.orderNumber ?? idx + 1,
        `${s.lastName} ${s.firstName}`,
        activeAttClass.name,
        attDate,
        attendanceStatusLabel(entry?.status),
        entry?.note || '—',
      ];
    });
    if (format === 'csv') {
      exportToExcelCsv(`131-idum-davomat-${activeAttClass.name}-${attDate}`, headers, rows);
    } else {
      exportToPrintablePdf({
        title: `Kunlik davomat jurnali — ${activeAttClass.name}`,
        subtitle: `Sinf rahbari: ${profile.firstName} ${profile.lastName}`,
        metaRows: [
          { label: 'Sinf', value: activeAttClass.name },
          { label: 'Sana', value: attDate },
          { label: 'Keldi', value: String(attSummary.present) },
          { label: 'Kelmadi', value: String(attSummary.absent) },
          { label: 'Sababli', value: String(attSummary.excused) },
        ],
        headers,
        rows,
      });
    }
  };

  const handleExportTeacherGrades = (format: 'csv' | 'pdf') => {
    if (filteredGradesHistory.length === 0) return;
    const headers = ['Sana', 'Dars', 'O‘quvchi', 'Sinf', 'Fan', 'Baho', 'Izoh'];
    const rows = filteredGradesHistory.map((g) => [
      g.date,
      `${g.lessonOrder}-dars`,
      g.studentName,
      g.className,
      g.subject,
      g.score,
      g.comment || '—',
    ]);
    if (format === 'csv') {
      exportToExcelCsv(`131-idum-baholar-${todayIso}`, headers, rows);
    } else {
      exportToPrintablePdf({
        title: 'Qo‘yilgan baholar jurnali',
        subtitle: `O‘qituvchi: ${profile.firstName} ${profile.lastName} (${profile.subject || 'Fan o‘qituvchisi'})`,
        metaRows: [
          { label: 'Jami yozuvlar', value: `${filteredGradesHistory.length} ta` },
          { label: 'O‘rtacha ball', value: avgGivenScore },
        ],
        headers,
        rows,
      });
    }
  };

  const filteredGradesHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return grades.filter((g) => {
      if (historyFilter === 'zeros' && g.score !== 0) return false;
      if (historyFilter === 'red_flags') return false;
      if (!q) return true;
      return `${g.studentName} ${g.className} ${g.subject}`.toLowerCase().includes(q);
    });
  }, [grades, historySearch, historyFilter]);

  const filteredBehaviorsHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return behaviors.filter((b) => {
      if (historyFilter === 'red_flags' && b.severity !== 'red_flag') return false;
      if (historyFilter === 'zeros') return false;
      if (!q) return true;
      return `${b.studentName} ${b.className} ${b.reason}`.toLowerCase().includes(q);
    });
  }, [behaviors, historySearch, historyFilter]);

  return (
    <Layout
      themeVariant="teacher"
      profile={profile}
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onSignOut={() => signOutAccount()}
      unreadNotificationsCount={unreadNotifs}
      onNotificationBellClick={() => setActiveTab('notifications')}
      unreadChatCount={unreadChatCount}
      onChatClick={() => setChatDrawerOpen((prev) => !prev)}
      isChatActive={chatDrawerOpen}
      onProfileClick={() => setOwnProfileModalOpen(true)}
    >
      {alertBanner && (
        <div
          className={`mb-5 p-4 rounded-2xl border text-sm flex items-center justify-between gap-3 shadow-xs ${
            alertBanner.type === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {alertBanner.type === 'warning' ? (
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            )}
            <span className="font-medium">{alertBanner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setAlertBanner(null)}
            className="p-1 rounded-lg hover:bg-black/5"
            aria-label="Yopish"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 1: BOSH SAHIFA (O‘QITUVCHI UMUMIY DASHBOARD)          */}
      {/* ========================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <LiveLessonTimerBanner
            schedules={schedules}
            role="teacher"
            onActionClick={() => setActiveTab('schedule')}
            actionLabel="To‘liq jadval"
          />

          {/* Teacher Hero Banner */}
          <section className="rounded-2xl bg-gradient-to-br from-[#0A1E3D] via-[#0F2A54] to-[#133568] text-white p-6 sm:p-7 shadow-sm border border-[#1E3A6E]/50">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-[#F2BA1D]">{formatTodayUzbek()}</p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Xush kelibsiz, {profile.firstName} {profile.lastName}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-sm text-slate-200 pt-0.5">
                  <span>{profile.subject || 'Fan o‘qituvchisi'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">{classes.length} ta sinf</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">{students.length} nafar o‘quvchi</span>
                  {homeroomClasses.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#F2BA1D] font-semibold">
                        Sinf rahbari: {homeroomClasses.map((c) => c.name).join(', ')}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 shrink-0">
                <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-center">
                  <p className="text-xs text-slate-200">Bugungi darslar</p>
                  <p className="font-mono-num text-xl sm:text-2xl font-bold text-[#F2BA1D] mt-0.5">
                    {todaySchedules.length} ta
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-center">
                  <p className="text-xs text-slate-200">Qo‘yilgan baho</p>
                  <p className="font-mono-num text-xl sm:text-2xl font-bold text-white mt-0.5">
                    {grades.length}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-center">
                  <p className="text-xs text-slate-200">E’tirozlar</p>
                  <p
                    className={`font-mono-num text-xl sm:text-2xl font-bold mt-0.5 ${
                      pendingAppeals.length > 0 ? 'text-[#F2BA1D]' : 'text-emerald-300'
                    }`}
                  >
                    {pendingAppeals.length}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 1-KARTOCHKA: BUGUNGI DARS JADVALI */}
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-lg font-bold text-[#0A1E3D]">Bugungi dars jadvali</h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  Fan, biriktirilgan sinf, xona va dars vaqti — tezkor baholashga o‘tish imkoniyati
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('schedule')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-[#0A1E3D] text-xs font-semibold text-[#0A1E3D] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                To‘liq jadval
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {todaySchedules.length === 0 ? (
              <div className="py-10 px-4 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200">
                <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700">
                  {isSundayToday
                    ? 'Bugun yakshanba — dam olish kuni.'
                    : 'Bugun uchun darslar belgilanmagan.'}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Haftalik dars jadvalini ko‘rish uchun «Dars jadvali» bo‘limiga o‘ting.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {todaySchedules.map((lesson) => (
                  <div
                    key={lesson.id}
                    className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-4 flex flex-col justify-between gap-3 hover:border-[#0A1E3D]/30 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono-num">
                          <span className="font-bold text-[#0A1E3D]">{lesson.lessonOrder}-dars</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {lesson.startTime}–{lesson.endTime}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{lesson.room}-xona</span>
                        </div>
                        <h4 className="text-base font-bold text-slate-900 mt-1 truncate">
                          {lesson.subject}
                        </h4>
                        <p className="text-sm font-semibold text-[#0A1E3D] mt-0.5">
                          {lesson.className} sinfi
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openGradingForLesson(lesson)}
                        className="px-3 py-1.5 rounded-xl bg-[#0A1E3D] text-white text-xs font-semibold hover:bg-[#133568] transition-colors whitespace-nowrap shrink-0"
                      >
                        Baholash
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 2-KARTOCHKA: BIRIKTIRILGAN SINFLAR */}
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-lg font-bold text-[#0A1E3D]">Biriktirilgan sinflar</h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  Siz dars beradigan va rahbarlik qiladigan sinflar ro‘yxati
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('grading')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-[#0A1E3D] text-xs font-semibold text-[#0A1E3D] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Baholash bo‘limi
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {classes.length === 0 ? (
              <div className="py-10 px-4 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200">
                <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700">
                  Sizga hali sinflar biriktirilmagan.
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Administrator sinflarni biriktirgandan so‘ng ular shu yerda ko‘rinadi.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {classes.map((cls) => {
                  const count = students.filter((s) => s.classId === cls.id).length;
                  const isHomeroom = cls.homeroomTeacherId === profile.uid;
                  return (
                    <div
                      key={cls.id}
                      className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-4 flex flex-col justify-between gap-4 hover:border-[#0A1E3D]/30 transition-colors"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-base font-bold text-[#0A1E3D]">{cls.name}</h4>
                          {isHomeroom && (
                            <span className="text-xs font-bold text-[#C69214]">Sinf rahbari</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 mt-1.5 font-mono-num">
                          {count} nafar o‘quvchi · Xona: {cls.room || '—'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedClassId(cls.id);
                            setActiveTab('grading');
                          }}
                          className="flex-1 py-2 px-3 rounded-xl bg-[#0A1E3D] text-white text-xs font-semibold hover:bg-[#133568] transition-colors whitespace-nowrap"
                        >
                          Sinfni baholash
                        </button>
                        {isHomeroom && (
                          <button
                            type="button"
                            onClick={() => {
                              setAttClassId(cls.id);
                              setAttDate(todayIso);
                              setActiveTab('attendance');
                            }}
                            className="py-2 px-3 rounded-xl border border-slate-300 bg-white text-[#0A1E3D] text-xs font-semibold hover:bg-slate-100 transition-colors whitespace-nowrap"
                          >
                            Davomat
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 3-BO‘LIM: BAHOLAR STATISTIKASI VA BUGUNGI DAVOMAT HOLATI */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Baholar statistikasi */}
            <section className="xl:col-span-2 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div>
                    <h3 className="text-lg font-bold text-[#0A1E3D]">Baholar statistikasi</h3>
                    <p className="text-sm text-slate-500 mt-0.5">
                      Siz qo‘ygan baholar soni, o‘rtacha ko‘rsatkich va ballar taqsimoti
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('history')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-[#0A1E3D] text-xs font-semibold text-[#0A1E3D] hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    Baholar tarixi
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {grades.length === 0 ? (
                  <div className="py-10 px-4 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200">
                    <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-700">
                      Hozircha baholar kiritilmagan.
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Dars davomida baho qo‘yganingizdan so‘ng statistika bu yerda yangilanadi.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-4 pb-4 border-b border-slate-100">
                      <div>
                        <p className="text-xs font-semibold text-slate-500">O‘rtacha qo‘yilgan ball</p>
                        <p className="font-mono-num text-3xl font-bold text-[#0A1E3D] mt-0.5">
                          {avgGivenScore}{' '}
                          <span className="text-sm font-medium text-slate-400">/ 5.00</span>
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-semibold text-slate-500">Jami baholar soni</p>
                        <p className="font-mono-num text-2xl font-bold text-slate-900 mt-0.5">
                          {grades.length} ta
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-3">
                        <p className="text-xs font-semibold text-emerald-800">5 ball</p>
                        <p className="font-mono-num text-xl font-bold text-emerald-900 mt-0.5">
                          {scoreCounts.s5}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-3">
                        <p className="text-xs font-semibold text-slate-600">4 ball</p>
                        <p className="font-mono-num text-xl font-bold text-[#0A1E3D] mt-0.5">
                          {scoreCounts.s4}
                        </p>
                      </div>
                      <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-3">
                        <p className="text-xs font-semibold text-amber-800">3 ball</p>
                        <p className="font-mono-num text-xl font-bold text-amber-900 mt-0.5">
                          {scoreCounts.s3}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-3">
                        <p className="text-xs font-semibold text-slate-600">1–2 ball</p>
                        <p className="font-mono-num text-xl font-bold text-slate-900 mt-0.5">
                          {scoreCounts.s12}
                        </p>
                      </div>
                      <div className="rounded-xl border border-red-200/80 bg-red-50/70 px-3.5 py-3 col-span-2 sm:col-span-1">
                        <p className="text-xs font-semibold text-red-800">0 ball</p>
                        <p className="font-mono-num text-xl font-bold text-red-700 mt-0.5">
                          {scoreCounts.s0}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Bugungi davomat holati */}
            <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-5">
                  <div>
                    <h3 className="text-lg font-bold text-[#0A1E3D]">Davomat holati</h3>
                    <p className="text-sm text-slate-500 mt-0.5">
                      {homeroomClasses.length > 0
                        ? `Bugungi kun (${todayIso}) · ${homeroomClasses.map((c) => c.name).join(', ')}`
                        : 'Sinf rahbari davomati'}
                    </p>
                  </div>
                  <CalendarCheck className="w-6 h-6 text-[#C69214] shrink-0" />
                </div>

                {homeroomClasses.length === 0 ? (
                  <div className="rounded-xl bg-slate-50 border border-slate-200/90 p-4 space-y-2">
                    <p className="text-sm font-semibold text-slate-900">
                      Fan o‘qituvchisi rejimi
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Kunlik davomatni faqat sinf rahbari o‘ziga biriktirilgan sinf uchun belgilaydi va saqlaydi. Boshqa sinflarning davomati o‘zgartirilmaydi.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    <div className="rounded-xl bg-[#0A1E3D] text-white p-4">
                      <p className="text-xs text-slate-300">Bugungi qatnashish ko‘rsatkichi</p>
                      <div className="flex items-baseline justify-between mt-1.5">
                        <p className="font-mono-num text-3xl font-bold text-[#F2BA1D]">
                          {todayHomeroomOverview.markedCount > 0
                            ? `${todayHomeroomOverview.rate}%`
                            : 'Kiritilmagan'}
                        </p>
                        <span className="font-mono-num text-xs text-slate-300">
                          {todayHomeroomOverview.markedCount} / {todayHomeroomOverview.homeroomStudentsTotal} nafar
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5 text-center">
                      <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-3">
                        <p className="text-xs font-semibold text-emerald-800">Keldi</p>
                        <p className="font-mono-num text-lg font-bold text-emerald-900 mt-0.5">
                          {todayHomeroomOverview.present}
                        </p>
                      </div>
                      <div className="rounded-xl bg-red-50/70 border border-red-200/80 p-3">
                        <p className="text-xs font-semibold text-red-800">Kelmadi</p>
                        <p className="font-mono-num text-lg font-bold text-red-900 mt-0.5">
                          {todayHomeroomOverview.absent}
                        </p>
                      </div>
                      <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 p-3">
                        <p className="text-xs font-semibold text-amber-800">Sababli</p>
                        <p className="font-mono-num text-lg font-bold text-amber-900 mt-0.5">
                          {todayHomeroomOverview.excused}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('attendance')}
                className="mt-5 w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-[#0A1E3D] text-xs font-semibold text-[#0A1E3D] hover:text-white transition-colors"
              >
                {homeroomClasses.length > 0 ? 'Kunlik davomatni belgilash' : 'Davomat tartibini ko‘rish'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </section>
          </div>

          {/* Analytics Charts (saqlangan grafiklar) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <GradeDistributionChart
              grades={grades}
              title="Baholar taqsimoti (0–5 ball)"
              subtitle="Darslarda qo‘yilgan baholar kesimidagi tahlil"
            />
            <SubjectAverageChart
              grades={grades}
              title="Fanlar bo‘yicha o‘rtacha ko‘rsatkich"
            />
          </div>

          {/* 4-BO‘LIM: XULQ-ATVOR NAZORATI VA BILDIRISHNOMALAR */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Xulq-atvor nazorati */}
            <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div>
                    <h3 className="text-lg font-bold text-[#0A1E3D]">Xulq-atvor nazorati</h3>
                    <p className="text-sm text-slate-500 mt-0.5">
                      Qizil belgilar va so‘nggi intizom yozuvlari tarixi
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setHistoryFilter('red_flags');
                      setActiveTab('history');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-[#0A1E3D] text-xs font-semibold text-[#0A1E3D] hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    Tarixni ko‘rish
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="rounded-xl bg-red-50/70 border border-red-200/80 p-3">
                    <p className="text-xs font-semibold text-red-800">Qizil belgi</p>
                    <p className="font-mono-num text-xl font-bold text-red-700 mt-0.5">
                      {behaviorBreakdown.redFlags}
                    </p>
                  </div>
                  <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 p-3">
                    <p className="text-xs font-semibold text-amber-800">Ogohlantirish</p>
                    <p className="font-mono-num text-xl font-bold text-amber-900 mt-0.5">
                      {behaviorBreakdown.warnings}
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-3">
                    <p className="text-xs font-semibold text-emerald-800">Ijobiy</p>
                    <p className="font-mono-num text-xl font-bold text-emerald-900 mt-0.5">
                      {behaviorBreakdown.positive}
                    </p>
                  </div>
                </div>

                {behaviors.length === 0 ? (
                  <div className="py-8 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200">
                    <Flag className="w-7 h-7 text-slate-300 mx-auto mb-1.5" />
                    <p className="text-sm font-medium text-slate-600">
                      Hozircha xulq-atvor yozuvlari kiritilmagan.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {behaviors.slice(0, 4).map((b) => (
                      <div key={b.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {b.studentName} · {b.className}
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-1">{b.reason}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <span
                            className={`text-xs font-bold block ${
                              b.severity === 'red_flag'
                                ? 'text-red-700'
                                : b.severity === 'warning'
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                            }`}
                          >
                            {b.severity === 'red_flag'
                              ? 'Qizil belgi'
                              : b.severity === 'warning'
                                ? 'Ogohlantirish'
                                : 'Ijobiy'}
                          </span>
                          <span className="font-mono-num text-xs text-slate-500">{b.date}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Bildirishnomalar */}
            <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div>
                    <h3 className="text-lg font-bold text-[#0A1E3D]">
                      Bildirishnomalar{' '}
                      {unreadNotifs > 0 && (
                        <span className="font-mono-num text-sm font-bold text-[#C69214] ml-1">
                          ({unreadNotifs} ta yangi)
                        </span>
                      )}
                    </h3>
                    <p className="text-sm text-slate-500 mt-0.5">
                      Ogohlantirishlar, e’tirozlar va tizim xabarlari
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('notifications')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-[#0A1E3D] text-xs font-semibold text-[#0A1E3D] hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    Barchasi
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {notifications.length === 0 ? (
                  <div className="py-10 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200">
                    <Bell className="w-7 h-7 text-slate-300 mx-auto mb-1.5" />
                    <p className="text-sm font-medium text-slate-600">
                      Yangi bildirishnomalar mavjud emas.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {notifications.slice(0, 4).map((n) => (
                      <div key={n.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2">
                            {n.type === 'zero_streak_alert' || n.type === 'red_flag_alert' ? (
                              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                            ) : (
                              <Bell className="w-4 h-4 text-[#C69214] shrink-0" />
                            )}
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {n.title}
                            </p>
                            {!n.isRead && (
                              <span className="text-xs font-semibold text-[#C69214] shrink-0">
                                · Yangi
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 line-clamp-2">{n.message}</p>
                        </div>
                        {!n.isRead && (
                          <button
                            type="button"
                            onClick={() => markNotificationRead(n)}
                            className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
                          >
                            O‘qildi
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* 5-BO‘LIM: YAQINLASHAYOTGAN TADBIRLAR VA MUSOBAQALAR */}
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-lg font-bold text-[#0A1E3D]">Yaqinlashayotgan tadbirlar va musobaqalar</h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  Maktabda rejalashtirilgan tadbirlar, olimpiada va musobaqalar jadvali
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('events')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-[#0A1E3D] text-xs font-semibold text-[#0A1E3D] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Barcha tadbirlar
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {events.length === 0 ? (
              <div className="py-10 px-4 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200">
                <Sparkles className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700">
                  Hozircha e’lon qilingan tadbirlar mavjud emas.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {events.slice(0, 3).map((ev) => {
                  const remainingSeats = Math.max(0, ev.totalCapacity - (ev.registeredCount || 0));
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedEvent(ev)}
                      className="group text-left rounded-2xl border border-slate-200/90 bg-white overflow-hidden hover:border-[#0A1E3D]/40 hover:shadow-md transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="aspect-[16/10] bg-slate-100 overflow-hidden relative">
                          <img
                            src={ev.imageUrl || campusFallbackImg}
                            alt={ev.title}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              if (e.currentTarget.src !== campusFallbackImg) {
                                e.currentTarget.src = campusFallbackImg;
                              }
                            }}
                            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                          />
                        </div>
                        <div className="p-4 space-y-1.5">
                          <div className="flex items-center gap-2 text-xs text-slate-500 font-mono-num">
                            <span>{ev.date}</span>
                            <span aria-hidden="true">·</span>
                            <span>{ev.time}</span>
                          </div>
                          <h4 className="text-base font-bold text-slate-900 line-clamp-2 group-hover:text-[#0A1E3D]">
                            {ev.title}
                          </h4>
                          <p className="text-xs text-slate-600 line-clamp-2">{ev.description}</p>
                        </div>
                      </div>
                      <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs gap-2">
                        <span className="text-slate-500 truncate">{ev.location}</span>
                        <span className="font-mono-num font-semibold text-[#0A1E3D] shrink-0">
                          {ev.registeredCount || 0}/{ev.totalCapacity} · {remainingSeats} bo‘sh
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: SINFLAR VA BAHOLASH                                */}
      {/* ========================================================= */}
      {activeTab === 'grading' && (
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#0A1E3D]">Darsda baholash va Elektron jurnal</h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Tezkor baholash ro‘yxati yoki sanalar bo‘yicha Elektron Jurnal (Matritsa) ko‘rinishi
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setGradingViewMode('list')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap ${
                    gradingViewMode === 'list'
                      ? 'bg-[#0A1E3D] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  Tezkor baholash
                </button>
                <button
                  type="button"
                  onClick={() => setGradingViewMode('matrix')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap ${
                    gradingViewMode === 'matrix'
                      ? 'bg-[#0A1E3D] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <TableIcon className="w-3.5 h-3.5" />
                  Elektron jurnal (Matritsa)
                </button>
              </div>
              {activeClass && (
                <span className="text-xs font-semibold text-[#0A1E3D] font-mono-num">
                  {classStudents.length} nafar o‘quvchi
                </span>
              )}
            </div>
          </div>

          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Sinfni tanlang</label>
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#0A1E3D] focus:outline-none"
                >
                  {classes.length === 0 && <option value="">Sinf biriktirilmagan</option>}
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.homeroomTeacherId === profile.uid ? '(Sinf rahbari)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Fan nomi</label>
                <select
                  value={subjectInput}
                  onChange={(e) => setSubjectInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#0A1E3D] focus:outline-none"
                >
                  {teacherAssignedSubjects.length === 0 ? (
                    <option value="">Fan biriktirilmagan</option>
                  ) : (
                    teacherAssignedSubjects.map((subj) => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Dars sanasi</label>
                <input
                  type="date"
                  value={lessonDate}
                  onChange={(e) => setLessonDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Dars tartibi</label>
                <select
                  value={lessonOrder}
                  onChange={(e) => setLessonOrder(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#0A1E3D] focus:outline-none"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <option key={n} value={n}>
                      {n}-dars
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
              <div className="w-full md:max-w-md lg:max-w-lg">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  O‘quvchini izlash
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Ism, familiya yoki tartib raqam bo‘yicha izlash..."
                    className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                  />
                  {studentSearch && (
                    <button
                      type="button"
                      onClick={() => setStudentSearch('')}
                      aria-label="Qidiruvni tozalash"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 md:pb-1">
                <div className="text-xs text-slate-500 font-medium">
                  Tanlangan dars:{' '}
                  <span className="font-mono-num font-semibold text-[#0A1E3D]">
                    {lessonDate} · {lessonOrder}-dars
                  </span>
                  {subjectInput && (
                    <>
                      {' '}
                      · <span className="font-semibold text-slate-700">{subjectInput}</span>
                    </>
                  )}
                </div>
                {activeClass && subjectInput && (
                  <button
                    type="button"
                    onClick={() =>
                      openLessonHomeworkModal({
                        classId: activeClass.id,
                        className: activeClass.name,
                        subject: subjectInput,
                        lessonOrder,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0A1E3D] text-[#F2BA1D] text-xs font-extrabold hover:bg-[#133568] transition-colors whitespace-nowrap shrink-0"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Uyga vazifa berish
                  </button>
                )}
              </div>
            </div>
          </div>

          {classStudents.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
              <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700">
                Tanlangan sinfda tasdiqlangan o‘quvchilar mavjud emas
              </p>
            </div>
          ) : gradingViewMode === 'matrix' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-200/90 px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-2">
                    <span className="font-semibold text-slate-600">Fan kesimi:</span>
                    <select
                      value={matrixSubjectFilter}
                      onChange={(e) => setMatrixSubjectFilter(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0A1E3D]"
                    >
                      <option value="current">
                        Tanlangan fan ({subjectInput || 'Barchasi'})
                      </option>
                      <option value="all">Barcha fanlarim</option>
                    </select>
                  </div>
                  <span className="font-mono-num font-semibold text-slate-700">
                    Sanalar: {matrixData.dates.length} kun
                  </span>
                  {matrixData.lowGradeStudentsCount > 0 && (
                    <span className="font-semibold text-amber-800 bg-amber-100 border border-amber-200 px-2.5 py-1 rounded-lg">
                      Bahosi kam (&lt;3): {matrixData.lowGradeStudentsCount} nafar
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleExportMatrix('csv')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 font-semibold hover:bg-emerald-100"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    Excel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportMatrix('pdf')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-[#0A1E3D] font-semibold hover:bg-slate-100"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    PDF
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0A1E3D] text-white">
                      <th className="sticky left-0 z-10 bg-[#0A1E3D] py-2.5 px-3 min-w-[215px] font-semibold border-r border-white/15">
                        № · O‘quvchi F.I.Sh
                      </th>
                      {matrixData.dates.map((d) => (
                        <th
                          key={d}
                          className="py-2.5 px-2.5 text-center font-mono-num font-semibold whitespace-nowrap border-r border-white/10 min-w-[66px]"
                        >
                          {d.slice(5)}
                        </th>
                      ))}
                      <th className="py-2.5 px-3 text-center whitespace-nowrap border-r border-white/10">
                        Baholar
                      </th>
                      <th className="py-2.5 px-3 text-center whitespace-nowrap border-r border-white/10">
                        O‘rtacha
                      </th>
                      <th className="py-2.5 px-3 text-center whitespace-nowrap bg-[#132f5c]">
                        Choraklik
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {matrixData.rows.map((row, idx) => {
                      const s = row.student;
                      const order = s.orderNumber ?? idx + 1;
                      return (
                        <tr
                          key={s.uid}
                          className={
                            row.isLowCount
                              ? 'bg-amber-50/40 hover:bg-amber-50/80'
                              : 'bg-white hover:bg-slate-50'
                          }
                        >
                          <td className="sticky left-0 z-10 bg-inherit py-2 px-3 border-r border-slate-200 font-semibold text-slate-900 whitespace-nowrap">
                            <span className="font-mono-num text-slate-400 mr-1.5">{order}.</span>
                            {s.lastName} {s.firstName}
                          </td>
                          {matrixData.dates.map((d) => {
                            const cellGrades = matrixData.byStudentDate.get(`${s.uid}|${d}`) || [];
                            return (
                              <td
                                key={d}
                                className="py-1.5 px-1.5 text-center border-r border-slate-100"
                              >
                                {cellGrades.length === 0 ? (
                                  <button
                                    type="button"
                                    title={`${s.lastName} ${s.firstName} — ${d} ga baho qo‘yish`}
                                    onClick={() => {
                                      setLessonDate(d);
                                      setGradingStudent(s);
                                      setSelectedScore(5);
                                    }}
                                    className="w-7 h-7 rounded-lg border border-dashed border-slate-200 text-slate-300 hover:border-[#0A1E3D] hover:text-[#0A1E3D] hover:bg-slate-100 font-bold transition-colors"
                                  >
                                    +
                                  </button>
                                ) : (
                                  <div className="flex flex-wrap items-center justify-center gap-1">
                                    {cellGrades.map((g) => (
                                      <span
                                        key={g.id}
                                        title={`${g.subject} (${g.lessonOrder}-dars)${
                                          g.comment ? `: ${g.comment}` : ''
                                        }`}
                                        className={`inline-flex items-center justify-center w-6 h-6 rounded-md font-mono-num font-extrabold ${
                                          g.score === 5
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : g.score === 4
                                              ? 'bg-sky-100 text-sky-900'
                                              : g.score === 3
                                                ? 'bg-amber-100 text-amber-900'
                                                : 'bg-red-100 text-red-700'
                                        }`}
                                      >
                                        {g.score}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </td>
                            );
                          })}
                          <td className="py-2 px-3 text-center border-r border-slate-100 font-mono-num">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-md font-bold ${
                                row.isLowCount
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {row.count}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-center border-r border-slate-100 font-mono-num font-bold text-[#0A1E3D]">
                            {row.count > 0 ? row.avg.toFixed(2) : '—'}
                          </td>
                          <td className="py-2 px-3 text-center font-mono-num">
                            {row.quarterlyFinal === null ? (
                              <span className="text-slate-400">—</span>
                            ) : (
                              <span
                                className={`inline-flex items-center justify-center w-7 h-7 rounded-lg font-extrabold ${
                                  row.quarterlyFinal === 5
                                    ? 'bg-emerald-700 text-white'
                                    : row.quarterlyFinal === 4
                                      ? 'bg-[#0A1E3D] text-white'
                                      : row.quarterlyFinal === 3
                                        ? 'bg-amber-500 text-white'
                                        : 'bg-red-600 text-white'
                                }`}
                              >
                                {row.quarterlyFinal}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-slate-500">
                Maslahat: bo‘sh katakchadagi «+» tugmasini bosib shu sana uchun darhol baho qo‘yishingiz mumkin. 3 tadan kam bahosi bor o‘quvchilar sariq fonda ajratib ko‘rsatiladi.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-3 pr-4">O‘quvchi</th>
                    <th className="py-3 pr-4">Ketma-ket 0 ball</th>
                    <th className="py-3 pr-4">Qizil belgilar</th>
                    <th className="py-3 text-right">Baholash va xulq-atvor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {classStudents.map((s, idx) => {
                    const nameKey = `${s.lastName.trim().toLowerCase()}|${s.firstName.trim().toLowerCase()}`;
                    const isDuplicate = (duplicateClassNames.get(nameKey) || 0) > 1;
                    const displayOrder = s.orderNumber ?? idx + 1;
                    const existingLessonGrade = currentLessonGradeByStudent.get(s.uid);
                    return (
                      <tr key={s.uid} className="hover:bg-slate-50/80">
                        <td className="py-3 pr-4">
                          <div className="flex flex-wrap items-center gap-2 font-bold text-slate-900">
                            <span className="font-mono-num text-slate-400 font-semibold">
                              {displayOrder}.
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setProfileLookup({
                                  uid: s.uid,
                                  fallback: {
                                    uid: s.uid,
                                    firstName: s.firstName,
                                    lastName: s.lastName,
                                    role: 'student',
                                    classId: s.classId,
                                    className: s.className,
                                  },
                                })
                              }
                              className="text-left hover:text-[#0A1E3D] hover:underline"
                            >
                              {s.lastName} {s.firstName}
                            </button>
                            {isDuplicate && (
                              <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                                #{displayOrder}
                              </span>
                            )}
                            {existingLessonGrade && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                {lessonOrder}-darsda baholangan: {existingLessonGrade.score} ball ({existingLessonGrade.subject})
                              </span>
                            )}
                          </div>
                          {(isDuplicate || s.notes) && (
                            <p className="text-xs text-slate-500 mt-0.5 pl-5">
                              {s.notes || 'Takroriy ism — tartib raqamiga e’tibor bering'}
                            </p>
                          )}
                        </td>
                        <td className="py-3 pr-4 font-mono-num">
                          <span className={`font-bold ${s.consecutiveZeros >= 3 ? 'text-red-600' : 'text-slate-700'}`}>
                            {s.consecutiveZeros} / 3
                          </span>
                        </td>
                        <td className="py-3 pr-4 font-mono-num">
                          <span className={`font-bold ${s.activeRedFlags >= 3 ? 'text-red-600' : 'text-slate-700'}`}>
                            {s.activeRedFlags} / 3
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setGradingStudent(s);
                                setSelectedScore(5);
                              }}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                                existingLessonGrade
                                  ? 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                                  : 'bg-[#0A1E3D] text-white hover:bg-[#133568]'
                              }`}
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              Baho (1–5)
                            </button>
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => handleQuickZero(s)}
                              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition-colors ${
                                existingLessonGrade
                                  ? 'border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200'
                                  : 'border-red-300 bg-red-50 text-red-800 hover:bg-red-100'
                              }`}
                            >
                              0 ball (Qatnashmadi)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setBehaviorStudent(s);
                                setSeverity('warning');
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-100 whitespace-nowrap transition-colors"
                            >
                              <Flag className="w-3.5 h-3.5 text-[#C69214]" />
                              Xulq-atvor
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: KUNLIK DAVOMAT (FAQAT SINF RAHBARI UCHUN)          */}
      {/* ========================================================= */}
      {activeTab === 'attendance' && (
        <div className="space-y-5">
          {auth.currentUser &&
            !emailVerifiedState &&
            auth.currentUser.email &&
            !auth.currentUser.email.endsWith('@131idum.uz') && (
              <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-amber-950 space-y-0.5">
                  <p className="font-bold">
                    Emailingiz ({auth.currentUser.email}) hali tasdiqlanmagan
                  </p>
                  <p className="text-amber-800">
                    Xavfsizlik uchun emailingizni tasdiqlab qo‘yish tavsiya etiladi.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={emailVerifyBusy}
                    onClick={async () => {
                      setEmailVerifyBusy(true);
                      try {
                        await sendVerificationEmailToCurrentUser();
                        showBanner(
                          'success',
                          `Tasdiqlash havolasi ${auth.currentUser?.email} manziliga yuborildi.`
                        );
                      } catch (err) {
                        showBanner(
                          'warning',
                          formatFirestoreErrorUz(err, 'Tasdiqlash xatini yuborishda xatolik.')
                        );
                      } finally {
                        setEmailVerifyBusy(false);
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#0A1E3D] text-white text-xs font-semibold hover:bg-[#133568] disabled:opacity-50 inline-flex items-center gap-1.5"
                  >
                    <MailCheck className="w-3.5 h-3.5" />
                    Tasdiqlash xatini yuborish
                  </button>
                  <button
                    type="button"
                    disabled={emailVerifyBusy}
                    onClick={async () => {
                      setEmailVerifyBusy(true);
                      try {
                        const res = await refreshCurrentUserVerification();
                        setEmailVerifiedState(res.emailVerified);
                        if (res.emailVerified) {
                          showBanner('success', 'Email muvaffaqiyatli tasdiqlandi.');
                        } else {
                          showBanner(
                            'warning',
                            'Email hali tasdiqlanmagan. Pochtangizdagi havolani bosing.'
                          );
                        }
                      } catch (err) {
                        showBanner(
                          'warning',
                          formatFirestoreErrorUz(err, 'Holatni tekshirishda xatolik.')
                        );
                      } finally {
                        setEmailVerifyBusy(false);
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl border border-amber-400 bg-white text-amber-950 text-xs font-semibold hover:bg-amber-100 disabled:opacity-50 inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${emailVerifyBusy ? 'animate-spin' : ''}`} />
                    Qayta tekshirish
                  </button>
                </div>
              </div>
            )}

          {homeroomClasses.length === 0 ? (
            <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-8 sm:p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
                <CalendarCheck className="w-6 h-6 text-[#C69214]" />
              </div>
              <h2 className="text-lg font-bold text-[#0A1E3D]">
                Kunlik davomatni faqat sinf rahbari oladi
              </h2>
              <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
                Sizga hozircha sinf rahbarligi biriktirilmagan. Har bir sinf rahbari faqat o‘z sinfi o‘quvchilarining kunlik davomatini belgilashi va tahrirlashi mumkin. Boshqa sinflarning davomatini ko‘rish yoki o‘zgartirish huquqi berilmagan.
              </p>
            </div>
          ) : (
            <>
              <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#0A1E3D]">
                      Kunlik davomat ({activeAttClass?.name || 'Sinf'})
                    </h2>
                    <p className="text-sm text-slate-500 mt-0.5">
                      Sinf rahbari sifatida o‘quvchilarning bir kunlik davomatini belgilang va saqlang
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={attClassStudents.length === 0}
                      onClick={() => handleExportTeacherAttendance('csv')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      Excel (CSV)
                    </button>
                    <button
                      type="button"
                      disabled={attClassStudents.length === 0}
                      onClick={() => handleExportTeacherAttendance('pdf')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-[#0A1E3D] hover:bg-slate-50 disabled:opacity-50"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      PDF yuklab olish
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const updated: Record<string, { status: AttendanceStatus | null; note: string }> = {};
                        for (const s of attClassStudents) {
                          updated[s.uid] = { status: 'present', note: attDraft[s.uid]?.note || '' };
                        }
                        setAttDraft(updated);
                        setAttWarningMsg(null);
                      }}
                      className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Barchasini «Keldi» belgilash
                    </button>
                    <button
                      type="button"
                      disabled={submitting || attClassStudents.length === 0}
                      onClick={handleRequestSaveAttendance}
                      className="px-4 py-2 rounded-xl bg-[#0A1E3D] text-white text-xs font-semibold hover:bg-[#133568] disabled:opacity-50"
                    >
                      {submitting ? 'Saqlanmoqda...' : 'Davomatni saqlash'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Biriktirilgan sinf (Sinf rahbari)
                    </label>
                    <select
                      value={attClassId}
                      onChange={(e) => setAttClassId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#0A1E3D] focus:outline-none"
                    >
                      {homeroomClasses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Sana</label>
                    <input
                      type="date"
                      value={attDate}
                      onChange={(e) => setAttDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Status indicators & counters */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-3 text-xs">
                  <div className="flex flex-wrap items-center gap-3 font-semibold font-mono-num">
                    <span className="text-slate-700">Jami: {attSummary.total}</span>
                    <span className="text-emerald-700">Keldi: {attSummary.present}</span>
                    <span className="text-red-600">Kelmadi: {attSummary.absent}</span>
                    <span className="text-amber-700">Sababli: {attSummary.excused}</span>
                    {attSummary.unmarked > 0 && (
                      <span className="text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md font-sans">
                        Belgilanmagan: {attSummary.unmarked}
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-semibold">
                    {attExistingSavedCount > 0 ? (
                      <span className="text-emerald-700">
                        ✓ {attDate} sanasi uchun kunlik davomat saqlangan (tahrirlash mumkin)
                      </span>
                    ) : (
                      <span className="text-slate-500">
                        {attDate} sanasi uchun hali saqlanmagan
                      </span>
                    )}
                  </div>
                </div>

                {attWarningMsg && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <span className="font-medium leading-relaxed">{attWarningMsg}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAttWarningMsg(null)}
                      className="text-amber-700 hover:text-amber-950"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {attClassStudents.length === 0 ? (
                  <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl text-sm text-slate-500">
                    Ushbu sinfda tasdiqlangan o‘quvchilar mavjud emas.
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                            <th className="py-2.5 pr-4 w-12">№</th>
                            <th className="py-2.5 pr-4">O‘quvchi</th>
                            <th className="py-2.5 pr-4">Holati</th>
                            <th className="py-2.5">Izoh (ixtiyoriy)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {attClassStudents.map((s, idx) => {
                            const current = attDraft[s.uid] || { status: null, note: '' };
                            const isUnmarked = !current.status;
                            const inlineExcuse = pendingExcuseRequests.find(
                              (r) =>
                                r.studentId === s.uid &&
                                r.dateFrom <= attDate &&
                                attDate <= r.dateTo
                            );
                            return (
                              <tr
                                key={s.uid}
                                className={
                                  isUnmarked && attWarningMsg
                                    ? 'bg-amber-50/70'
                                    : 'hover:bg-slate-50'
                                }
                              >
                                <td className="py-2.5 pr-4 font-mono-num text-slate-500">
                                  {s.orderNumber ?? idx + 1}
                                </td>
                                <td className="py-2.5 pr-4 font-semibold text-slate-900">
                                  <div className="whitespace-nowrap">
                                    {s.lastName} {s.firstName}
                                    {isUnmarked && (
                                      <span className="ml-2 text-xs font-medium text-amber-700">
                                        (belgilanmagan)
                                      </span>
                                    )}
                                  </div>
                                  {inlineExcuse && (
                                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                      <span className="text-[11px] font-semibold text-amber-900 bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-md">
                                        Spravka: {inlineExcuse.reasonCategory}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => setInspectingExcuse(inlineExcuse)}
                                        className="px-2 py-0.5 rounded-md border border-slate-300 bg-white text-[11px] font-semibold text-[#0A1E3D] hover:bg-slate-50 whitespace-nowrap"
                                      >
                                        Ko‘rish
                                      </button>
                                      <button
                                        type="button"
                                        disabled={excuseBusyId === inlineExcuse.id}
                                        onClick={() => handleResolveExcuse(inlineExcuse, 'approved')}
                                        className="px-2 py-0.5 rounded-md bg-emerald-700 text-white text-[11px] font-semibold hover:bg-emerald-600 disabled:opacity-50 whitespace-nowrap"
                                      >
                                        Tasdiqlash (Sababli)
                                      </button>
                                    </div>
                                  )}
                                </td>
                                <td className="py-2.5 pr-4">
                                  <div className="inline-flex gap-1.5">
                                    {(
                                      [
                                        { val: 'present', label: 'Keldi', activeCls: 'bg-emerald-700 text-white border-emerald-700' },
                                        { val: 'absent', label: 'Kelmadi', activeCls: 'bg-red-600 text-white border-red-600' },
                                        { val: 'excused', label: 'Sababli', activeCls: 'bg-amber-600 text-white border-amber-600' },
                                      ] as const
                                    ).map((opt) => (
                                      <button
                                        key={opt.val}
                                        type="button"
                                        onClick={() => {
                                          setAttDraft((prev) => ({
                                            ...prev,
                                            [s.uid]: { ...current, status: opt.val },
                                          }));
                                          if (attWarningMsg) setAttWarningMsg(null);
                                        }}
                                        className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                                          current.status === opt.val
                                            ? opt.activeCls
                                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                        }`}
                                      >
                                        {opt.label}
                                      </button>
                                    ))}
                                  </div>
                                </td>
                                <td className="py-2.5">
                                  <input
                                    type="text"
                                    maxLength={200}
                                    value={current.note}
                                    onChange={(e) =>
                                      setAttDraft((prev) => ({
                                        ...prev,
                                        [s.uid]: { ...current, note: e.target.value },
                                      }))
                                    }
                                    placeholder="Masalan: Tibbiy ma’lumotnoma..."
                                    className="w-full min-w-[180px] px-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:border-[#0A1E3D] focus:outline-none"
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-slate-500">
                        {attDate} sanasi uchun {activeAttClass?.name} sinfining bitta umumiy kunlik davomati saqlanadi.
                      </p>
                      <button
                        type="button"
                        disabled={submitting || attClassStudents.length === 0}
                        onClick={handleRequestSaveAttendance}
                        className="px-5 py-2.5 rounded-xl bg-[#0A1E3D] text-white text-xs font-semibold hover:bg-[#133568] disabled:opacity-50 self-end sm:self-auto"
                      >
                        {submitting ? 'Saqlanmoqda...' : 'Davomatni saqlash'}
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* Saved Daily Attendance Summary & Change History */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 space-y-3">
                  <h3 className="text-base font-bold text-[#0A1E3D]">
                    Saqlangan kunlik davomatlar ({savedDatesSummary.length})
                  </h3>
                  {savedDatesSummary.length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">
                      Hozircha kunlik davomat yozuvlari saqlanmagan.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                      {savedDatesSummary.slice(0, 30).map((g) => (
                        <div
                          key={g.key}
                          className="py-2.5 flex items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-900 font-mono-num">
                              {g.date} · {g.className}
                            </p>
                            <p className="text-slate-600 mt-0.5">
                              Keldi: <span className="text-emerald-700 font-semibold">{g.present}</span> · Kelmadi:{' '}
                              <span className="text-red-600 font-semibold">{g.absent}</span> · Sababli:{' '}
                              <span className="text-amber-700 font-semibold">{g.excused}</span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setAttClassId(g.classId);
                              setAttDate(g.date);
                            }}
                            className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-[#0A1E3D] hover:bg-slate-50 shrink-0"
                          >
                            Ochish / Tahrirlash
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 space-y-3">
                  <h3 className="text-base font-bold text-[#0A1E3D]">
                    Davomat o‘zgarishlari tarixi ({attendanceAuditLogs.length})
                  </h3>
                  {attendanceAuditLogs.length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">
                      O‘zgarishlar tarixi hali mavjud emas.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                      {attendanceAuditLogs.slice(0, 30).map((log) => (
                        <div key={log.id} className="py-2.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900">{log.action}</span>
                            <span className="text-slate-500">{log.actorName}</span>
                          </div>
                          <p className="text-slate-600 mt-0.5 leading-relaxed">{log.details}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              {/* Parent Excuse Requests (Spravka / Ariza) */}
              <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[#0A1E3D] flex items-center gap-2">
                      <FileCheck2 className="w-5 h-5 text-[#C69214]" />
                      Ota-onalardan kelgan ma’lumotnomalar ({excuseRequests.length})
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Tasdiqlangan ma’lumotnomalar tegishli sanalarda avtomatik «Sababli» davomat sifatida belgilanadi
                    </p>
                  </div>
                  {pendingExcuseRequests.length > 0 && (
                    <span className="text-xs font-bold text-amber-800 bg-amber-100 px-3 py-1 rounded-lg">
                      {pendingExcuseRequests.length} ta yangi ariza
                    </span>
                  )}
                </div>

                {excuseRequests.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-xl">
                    Hozircha ota-onalardan dars qoldirish ma’lumotnomalari kelib tushmagan.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {excuseRequests.map((req) => (
                      <div key={req.id} className="py-4 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-bold text-[#0A1E3D]">
                                {req.studentName} ({req.className})
                              </p>
                              <span className="font-mono-num text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                                {req.dateFrom}
                                {req.dateTo && req.dateTo !== req.dateFrom ? ` — ${req.dateTo}` : ''}
                              </span>
                              <span className="text-xs font-semibold text-[#C69214]">
                                {req.reasonCategory}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600">
                              Ota-ona: <strong className="text-slate-800">{req.parentName}</strong>
                              {req.attachmentNote ? ` · Hujjat izohi: ${req.attachmentNote}` : ''}
                            </p>
                            <p className="text-sm text-slate-800 bg-slate-50 border border-slate-200/80 rounded-xl p-3 mt-1">
                              {req.reasonText}
                            </p>
                          </div>
                          <div className="shrink-0">
                            {req.status === 'pending' ? (
                              <span className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                                Kutilmoqda
                              </span>
                            ) : req.status === 'approved' ? (
                              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                                Tasdiqlangan
                              </span>
                            ) : (
                              <span className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 px-2.5 py-1 rounded-lg">
                                Rad etilgan
                              </span>
                            )}
                          </div>
                        </div>

                        {req.status === 'pending' ? (
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
                            <input
                              type="text"
                              maxLength={300}
                              value={excuseNotesDraft[req.id] || ''}
                              onChange={(e) =>
                                setExcuseNotesDraft((prev) => ({
                                  ...prev,
                                  [req.id]: e.target.value,
                                }))
                              }
                              placeholder="Sinf rahbari izohi (ixtiyoriy)..."
                              className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs focus:border-[#0A1E3D] focus:outline-none"
                            />
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={excuseBusyId === req.id}
                                onClick={() => handleResolveExcuse(req, 'approved')}
                                className="px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-600 disabled:opacity-50"
                              >
                                Tasdiqlash (Sababli)
                              </button>
                              <button
                                type="button"
                                disabled={excuseBusyId === req.id}
                                onClick={() => handleResolveExcuse(req, 'rejected')}
                                className="px-3.5 py-2 rounded-xl border border-red-300 text-red-700 text-xs font-semibold hover:bg-red-50 disabled:opacity-50"
                              >
                                Rad etish
                              </button>
                            </div>
                          </div>
                        ) : (
                          req.teacherNote && (
                            <p className="text-xs text-slate-500">
                              Sinf rahbari xulosasi: <span className="text-slate-700">{req.teacherNote}</span>
                            </p>
                          )
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3B: UYGA VAZIFA VA DARS MATERIALLARI                  */}
      {/* ========================================================= */}
      {activeTab === 'homework' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#0A1E3D] flex items-center gap-2">
                <FilePlus2 className="w-5 h-5 text-[#C69214]" />
                Yangi uyga vazifa va dars materiali berish
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Har bir dars uchun vazifa matni, topshirish muddati va konspekt/slayd havolasini biriktiring
              </p>
            </div>

            <form onSubmit={handleCreateHomework} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Sinf</label>
                  <select
                    value={hwClassId}
                    onChange={(e) => setHwClassId(e.target.value)}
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
                    value={hwSubject}
                    onChange={(e) => setHwSubject(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#0A1E3D] focus:outline-none"
                  >
                    {teacherAssignedSubjects.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Dars tartibi</label>
                  <select
                    value={hwLessonOrder}
                    onChange={(e) => setHwLessonOrder(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#0A1E3D] focus:outline-none"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <option key={n} value={n}>
                        {n}-dars
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Topshirish muddati (Deadline)
                  </label>
                  <input
                    type="date"
                    required
                    value={hwDueDate}
                    onChange={(e) => setHwDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Vazifa mavzusi / sarlavhasi
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={180}
                    value={hwTitle}
                    onChange={(e) => setHwTitle(e.target.value)}
                    placeholder="Masalan: 14-mavzu. Kvadrat tenglamalar va misollar yechish"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Konspekt / Slayd nomi (ixtiyoriy)
                    </label>
                    <input
                      type="text"
                      maxLength={160}
                      value={hwMaterialTitle}
                      onChange={(e) => setHwMaterialTitle(e.target.value)}
                      placeholder="Masalan: PDF konspekt va slayd"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Material havolasi URL (ixtiyoriy)
                    </label>
                    <input
                      type="url"
                      maxLength={500}
                      value={hwMaterialUrl}
                      onChange={(e) => setHwMaterialUrl(e.target.value)}
                      placeholder="https://drive.google.com/..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Uyga vazifa matni va bajarish ko‘rsatmasi
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={2}
                  maxLength={2000}
                  value={hwDescription}
                  onChange={(e) => setHwDescription(e.target.value)}
                  placeholder="Darslikdagi mashqlar, topshirish tartibi va baholash mezonlarini yozing..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={hwIncludeQuiz}
                      onChange={(e) => setHwIncludeQuiz(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-[#0A1E3D] focus:ring-[#0A1E3D]"
                    />
                    <span className="text-sm font-bold text-[#0A1E3D]">
                      Avto-test biriktirish (3–5 ta savol, 4 variantli — +10 IDUM Coin)
                    </span>
                  </label>
                  {hwIncludeQuiz && (
                    <div className="flex items-center gap-2">
                      {hwQuizQuestions.length < 5 && (
                        <button
                          type="button"
                          onClick={() =>
                            setHwQuizQuestions((prev) => [
                              ...prev,
                              { question: '', options: ['', '', '', ''], correctIndex: 0 },
                            ])
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0A1E3D] text-white text-xs font-semibold hover:bg-[#133568]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Savol qo‘shish ({hwQuizQuestions.length}/5)
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {hwIncludeQuiz && (
                  <div className="space-y-3">
                    {hwQuizQuestions.map((q, qIdx) => (
                      <div
                        key={qIdx}
                        className="rounded-xl bg-white border border-slate-200 p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#0A1E3D]">
                            {qIdx + 1}-test savoli
                          </span>
                          {hwQuizQuestions.length > 3 && (
                            <button
                              type="button"
                              onClick={() =>
                                setHwQuizQuestions((prev) => prev.filter((_, idx) => idx !== qIdx))
                              }
                              className="text-xs font-semibold text-red-600 hover:underline"
                            >
                              O‘chirish
                            </button>
                          )}
                        </div>
                        <input
                          type="text"
                          required={hwIncludeQuiz}
                          maxLength={400}
                          value={q.question}
                          onChange={(e) => {
                            const val = e.target.value;
                            setHwQuizQuestions((prev) =>
                              prev.map((item, idx) => (idx === qIdx ? { ...item, question: val } : item))
                            );
                          }}
                          placeholder="Savol matnini kiriting..."
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, oIdx) => (
                            <div key={oIdx} className="flex items-center gap-2">
                              <input
                                type="radio"
                                name={`hw-correct-${qIdx}`}
                                checked={q.correctIndex === oIdx}
                                onChange={() =>
                                  setHwQuizQuestions((prev) =>
                                    prev.map((item, idx) =>
                                      idx === qIdx ? { ...item, correctIndex: oIdx } : item
                                    )
                                  )
                                }
                                title="To‘g‘ri javob"
                              />
                              <input
                                type="text"
                                required={hwIncludeQuiz}
                                maxLength={200}
                                value={opt}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setHwQuizQuestions((prev) =>
                                    prev.map((item, idx) =>
                                      idx === qIdx
                                        ? {
                                            ...item,
                                            options: item.options.map((o, k) => (k === oIdx ? val : o)),
                                          }
                                        : item
                                    )
                                  );
                                }}
                                placeholder={`${['A', 'B', 'C', 'D'][oIdx]} variant`}
                                className={`flex-1 px-2.5 py-1.5 rounded-lg border text-xs text-slate-900 focus:outline-none ${
                                  q.correctIndex === oIdx
                                    ? 'border-emerald-400 bg-emerald-50/40'
                                    : 'border-slate-300 bg-white'
                                }`}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting || classes.length === 0}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A1E3D] text-white text-xs font-semibold hover:bg-[#133568] disabled:opacity-50"
                >
                  <FilePlus2 className="w-4 h-4 text-[#F2BA1D]" />
                  {submitting ? 'Yuborilmoqda...' : 'Sinfga vazifa yuborish'}
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-bold text-[#0A1E3D]">
              Yuborilgan uyga vazifalar ({homeworks.length})
            </h3>
            {homeworks.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50 text-sm text-slate-500">
                Hozircha uyga vazifalar yaratilmagan.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {homeworks.map((hw) => {
                  const classRoster = students.filter((s) => s.classId === hw.classId);
                  const hwComps = homeworkCompletions.filter((c) => c.homeworkId === hw.id);
                  const approvedCount = hwComps.filter(
                    (c) => c.status === 'approved' || (!c.status && c.completed)
                  ).length;
                  const submittedCount = hwComps.filter((c) => c.status === 'submitted').length;
                  const isExpanded = expandedHwId === hw.id;
                  return (
                    <div key={hw.id} className="py-4 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="px-2 py-0.5 rounded-md bg-[#0A1E3D] text-white font-bold">
                              {hw.className}
                            </span>
                            <span className="font-bold text-[#C69214]">{hw.subject}</span>
                            <span className="font-mono-num text-slate-500">
                              Muddat: {hw.dueDate}
                            </span>
                            {hw.questions && hw.questions.length >= 3 && (
                              <span className="px-2 py-0.5 rounded-md bg-amber-100 text-[#0A1E3D] font-bold">
                                Avto-test · {hw.questions.length} savol · +{hw.coinReward || 10} Coin
                              </span>
                            )}
                          </div>
                          <h4 className="text-sm font-bold text-slate-900">{hw.title}</h4>
                          <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                            {hw.description}
                          </p>
                          {hw.materialUrl && (
                            <a
                              href={hw.materialUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A1E3D] hover:underline pt-1"
                            >
                              <ExternalLink className="w-3.5 h-3.5 text-[#C69214]" />
                              {hw.materialTitle || 'Dars materiali / Slaydni ochish'}
                            </a>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setExpandedHwId(isExpanded ? null : hw.id)}
                            className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-[#0A1E3D] hover:bg-slate-50 font-mono-num whitespace-nowrap"
                          >
                            Topshirganlar: {approvedCount}/{classRoster.length || '?'}
                            {submittedCount > 0 ? ` (${submittedCount} tekshiruvda)` : ''}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteHomeworkByTeacher(profile, hw)}
                            className="p-1.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50"
                            title="Vazifani o‘chirish"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      {isExpanded && (
                        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5 text-xs">
                          {classRoster.length === 0 ? (
                            <p className="text-slate-500">Bu sinfda tasdiqlangan o‘quvchilar topilmadi.</p>
                          ) : (
                            classRoster.map((student) => {
                              const comp = hwComps.find((c) => c.studentId === student.uid);
                              const busyKey = `${hw.id}_${student.uid}`;
                              const status: 'pending' | 'submitted' | 'approved' | 'revision_requested' = comp
                                ? comp.status || (comp.completed ? 'approved' : 'pending')
                                : 'pending';
                              return (
                                <div
                                  key={student.uid}
                                  className="rounded-xl bg-white border border-slate-200 p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                                >
                                  <div className="space-y-1 min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-bold text-slate-900">
                                        {student.orderNumber ? `${student.orderNumber}. ` : ''}
                                        {student.lastName} {student.firstName}
                                      </span>
                                      <span
                                        className={`px-2 py-0.5 rounded-md font-bold text-[11px] ${
                                          status === 'approved'
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : status === 'submitted'
                                              ? 'bg-amber-100 text-amber-900'
                                              : status === 'revision_requested'
                                                ? 'bg-red-100 text-red-700'
                                                : 'bg-slate-100 text-slate-600'
                                        }`}
                                      >
                                        {status === 'approved'
                                          ? `Bajarildi${comp?.coinsAwarded ? ` (+${comp.coinsAwarded} Coin)` : ''}`
                                          : status === 'submitted'
                                            ? 'Topshirildi'
                                            : status === 'revision_requested'
                                              ? 'Qayta ishlash'
                                              : 'Kutilmoqda'}
                                      </span>
                                      {typeof comp?.quizCorrectCount === 'number' &&
                                        typeof comp?.quizTotalQuestions === 'number' && (
                                          <span className="font-mono-num text-[11px] font-bold text-[#0A1E3D] bg-slate-100 px-2 py-0.5 rounded-md">
                                            Test: {comp.quizCorrectCount}/{comp.quizTotalQuestions}
                                          </span>
                                        )}
                                    </div>
                                    {comp?.note && (
                                      <p className="text-slate-600">O‘quvchi izohi: {comp.note}</p>
                                    )}
                                    {comp?.teacherFeedback && (
                                      <p className="text-slate-500">Ustoz izohi: {comp.teacherFeedback}</p>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                                    <input
                                      type="text"
                                      maxLength={250}
                                      value={hwFeedbackDraft[busyKey] ?? ''}
                                      onChange={(e) =>
                                        setHwFeedbackDraft((prev) => ({
                                          ...prev,
                                          [busyKey]: e.target.value,
                                        }))
                                      }
                                      placeholder="Izoh (ixtiyoriy)..."
                                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs w-44 focus:border-[#0A1E3D] focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      disabled={hwReviewBusyKey === busyKey}
                                      onClick={() =>
                                        handleReviewHomework({
                                          homework: hw,
                                          completion: comp,
                                          student,
                                          decision: 'approved',
                                        })
                                      }
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-700 text-white font-semibold hover:bg-emerald-600 disabled:opacity-50 whitespace-nowrap"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      Qabul qilindi (+{hw.coinReward || 10} Coin)
                                    </button>
                                    <button
                                      type="button"
                                      disabled={hwReviewBusyKey === busyKey}
                                      onClick={() =>
                                        handleReviewHomework({
                                          homework: hw,
                                          completion: comp,
                                          student,
                                          decision: 'revision_requested',
                                        })
                                      }
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-300 text-red-700 font-semibold hover:bg-red-50 disabled:opacity-50 whitespace-nowrap"
                                    >
                                      <RotateCcw className="w-3.5 h-3.5" />
                                      Qayta ishlash
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3C: TEZKOR ONLAYN TESTLAR (AVTO-BAHOLASH)             */}
      {/* ========================================================= */}
      {activeTab === 'tests' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#0A1E3D] flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-[#C69214]" />
                Tezkor onlayn test yaratish (Avto-baholash + IDUM Coin)
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                5–10 ta test savolini tuzing va sinfga yuboring. O‘quvchi yechgach baho jurnalga va IDUM Coin hisobiga avtomatik tushadi.
              </p>
            </div>

            <form onSubmit={handleCreateOnlineTest} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Sinf</label>
                  <select
                    value={testClassId}
                    onChange={(e) => setTestClassId(e.target.value)}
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
                    value={testSubject}
                    onChange={(e) => setTestSubject(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#0A1E3D] focus:outline-none"
                  >
                    {teacherAssignedSubjects.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Test nomi</label>
                  <input
                    type="text"
                    required
                    maxLength={180}
                    value={testTitle}
                    onChange={(e) => setTestTitle(e.target.value)}
                    placeholder="Masalan: Python sikllar bo‘yicha 5 daqiqalik tezkor test"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Daqiqa</label>
                    <input
                      type="number"
                      min={2}
                      max={120}
                      value={testDuration}
                      onChange={(e) => setTestDuration(Number(e.target.value))}
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Coin</label>
                    <input
                      type="number"
                      min={5}
                      max={100}
                      step={5}
                      value={testCoinReward}
                      onChange={(e) => setTestCoinReward(Number(e.target.value))}
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm font-mono-num"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0A1E3D]">
                    Savollar ({testQuestions.length} / 10 ta)
                  </span>
                  {testQuestions.length < 10 && (
                    <button
                      type="button"
                      onClick={() =>
                        setTestQuestions((prev) => [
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

                {testQuestions.map((q, qIdx) => (
                  <div
                    key={qIdx}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0A1E3D] font-mono-num">
                        {qIdx + 1}-savol
                      </span>
                      {testQuestions.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setTestQuestions((prev) => prev.filter((_, i) => i !== qIdx))
                          }
                          className="text-xs font-semibold text-red-600 hover:underline"
                        >
                          Olib tashlash
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      maxLength={300}
                      value={q.question}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTestQuestions((prev) =>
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
                            name={`correct-${qIdx}`}
                            checked={q.correctIndex === oIdx}
                            onChange={() =>
                              setTestQuestions((prev) =>
                                prev.map((item, i) =>
                                  i === qIdx ? { ...item, correctIndex: oIdx } : item
                                )
                              )
                            }
                            title="To‘g‘ri javob"
                            className="accent-[#0A1E3D] w-4 h-4 shrink-0"
                          />
                          <input
                            type="text"
                            maxLength={180}
                            value={opt}
                            onChange={(e) => {
                              const val = e.target.value;
                              setTestQuestions((prev) =>
                                prev.map((item, i) =>
                                  i === qIdx
                                    ? {
                                        ...item,
                                        options: item.options.map((o, j) =>
                                          j === oIdx ? val : o
                                        ),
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

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting || classes.length === 0}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A1E3D] text-white text-xs font-semibold hover:bg-[#133568] disabled:opacity-50"
                >
                  <Coins className="w-4 h-4 text-[#F2BA1D]" />
                  {submitting ? 'Yaratilmoqda...' : 'Testni sinfga yuborish'}
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-bold text-[#0A1E3D]">
              Faol testlar va natijalar ({onlineTests.length})
            </h3>
            {onlineTests.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50 text-sm text-slate-500">
                Hozircha tezkor onlayn testlar yaratilmagan.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {onlineTests.map((t) => {
                  const subs = testSubmissions.filter((s) => s.testId === t.id);
                  const isExpanded = expandedTestId === t.id;
                  return (
                    <div key={t.id} className="py-4 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="px-2 py-0.5 rounded-md bg-[#0A1E3D] text-white font-bold">
                              {t.className}
                            </span>
                            <span className="font-bold text-[#C69214]">{t.subject}</span>
                            <span className="font-mono-num text-slate-500">
                              {t.questionsCount} savol · {t.durationMinutes} daqiqa · +{t.coinReward} Coin
                            </span>
                          </div>
                          <h4 className="text-sm font-bold text-slate-900 mt-1">{t.title}</h4>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setExpandedTestId(isExpanded ? null : t.id)}
                            className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-[#0A1E3D] hover:bg-slate-50 font-mono-num whitespace-nowrap"
                          >
                            Topshirganlar: {subs.length} nafar
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteOnlineTestByTeacher(profile, t)}
                            className="p-1.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50"
                            title="Testni o‘chirish"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      {isExpanded && (
                        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                          {subs.length === 0 ? (
                            <p className="text-xs text-slate-500">Hali o‘quvchilar testni yechmagan.</p>
                          ) : (
                            <div className="overflow-x-auto">
                              <table className="w-full text-left text-xs">
                                <thead>
                                  <tr className="border-b border-slate-200 text-slate-500">
                                    <th className="py-1.5 pr-3">O‘quvchi</th>
                                    <th className="py-1.5 pr-3">To‘g‘ri</th>
                                    <th className="py-1.5 pr-3">Foiz</th>
                                    <th className="py-1.5 pr-3">Jurnal bahosi</th>
                                    <th className="py-1.5">Coin</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200/70 font-mono-num">
                                  {subs.map((sub) => (
                                    <tr key={sub.id}>
                                      <td className="py-1.5 pr-3 font-sans font-semibold text-slate-900">
                                        {sub.studentName}
                                      </td>
                                      <td className="py-1.5 pr-3">
                                        {sub.correctCount}/{sub.totalQuestions}
                                      </td>
                                      <td className="py-1.5 pr-3">{sub.percentage}%</td>
                                      <td className="py-1.5 pr-3 font-bold text-[#0A1E3D]">
                                        {sub.score} ball
                                      </td>
                                      <td className="py-1.5 font-bold text-amber-700">
                                        +{sub.coinsEarned}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3C-1: DARS ISHLANMASI (45 DAQIQALIK TEXNOLOGIK XARITA) */}
      {/* ========================================================= */}
      {activeTab === 'lesson_plans' && (
        <TeacherLessonPlanBuilder
          teacher={profile}
          classes={classes}
          assignedSubjects={teacherAssignedSubjects}
          lessonPlans={lessonPlans}
          todayIso={todayIso}
          onNotify={showBanner}
        />
      )}

      {/* ========================================================= */}
      {/* TAB 3C-2: PROFESSIONAL TEST TUZUVCHI                      */}
      {/* ========================================================= */}
      {activeTab === 'test_builder' && (
        <TeacherTestBuilder
          teacher={profile}
          classes={classes}
          assignedSubjects={teacherAssignedSubjects}
          onNotify={showBanner}
          onPublishedSuccess={() => setActiveTab('tests')}
        />
      )}

      {/* ========================================================= */}
      {/* TAB 3D: SINF RAHBARI E'LONLARI (OTA-ONALARGA XABAR)       */}
      {/* ========================================================= */}
      {activeTab === 'announcements' && (
        <div className="space-y-6">
          {homeroomClasses.length === 0 ? (
            <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-8 text-center space-y-2">
              <Megaphone className="w-10 h-10 text-[#C69214] mx-auto" />
              <h2 className="text-lg font-bold text-[#0A1E3D]">
                Sinf e’lonlari faqat sinf rahbarlari uchun
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Sizga sinf rahbarligi biriktirilgach, butun sinf ota-onalariga bitta tugma bilan ommaviy xabar yuborishingiz va kimlar o‘qiganini kuzatishingiz mumkin.
              </p>
            </div>
          ) : (
            <>
              <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-5">
                <div>
                  <h2 className="text-lg font-bold text-[#0A1E3D] flex items-center gap-2">
                    <Megaphone className="w-5 h-5 text-[#C69214]" />
                    Ota-onalarga ommaviy sinf e’loni yuborish
                  </h2>
                  <p className="text-sm text-slate-500 mt-0.5">
                    Ota-onalar majlisi, choraklik imtihon yoki muhim tadbirlar haqida bitta bosishda butun sinfga xabar yuboring
                  </p>
                </div>

                <form onSubmit={handleSendClassAnnouncement} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Rahbarlik sinfi
                      </label>
                      <select
                        value={annClassId}
                        onChange={(e) => setAnnClassId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#0A1E3D] focus:outline-none"
                      >
                        {homeroomClasses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        E’lon turi
                      </label>
                      <select
                        value={annCategory}
                        onChange={(e) => setAnnCategory(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#0A1E3D] focus:outline-none"
                      >
                        <option value="Ota-onalar majlisi">Ota-onalar majlisi</option>
                        <option value="Imtihon ogohlantirishi">Imtihon ogohlantirishi</option>
                        <option value="Maktab tadbiri">Maktab tadbiri</option>
                        <option value="Muhim eslatma">Muhim eslatma</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Sarlavha
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={180}
                        value={annTitle}
                        onChange={(e) => setAnnTitle(e.target.value)}
                        placeholder="Masalan: Shanba kuni soat 10:00 da ota-onalar majlisi"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Xabar matni
                    </label>
                    <textarea
                      rows={3}
                      required
                      minLength={3}
                      maxLength={2000}
                      value={annMessage}
                      onChange={(e) => setAnnMessage(e.target.value)}
                      placeholder="Barcha ota-onalar uchun batafsil xabar matnini kiriting..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A1E3D] text-white text-xs font-semibold hover:bg-[#133568] disabled:opacity-50"
                    >
                      <Megaphone className="w-4 h-4 text-[#F2BA1D]" />
                      {submitting ? 'Yuborilmoqda...' : 'Butun sinf ota-onalariga yuborish'}
                    </button>
                  </div>
                </form>
              </div>

              <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-4">
                <h3 className="text-base font-bold text-[#0A1E3D]">
                  Yuborilgan e’lonlar va o‘qish statistikasi ({classAnnouncements.length})
                </h3>
                {classAnnouncements.length === 0 ? (
                  <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50 text-sm text-slate-500">
                    Hozircha sinf e’lonlari yuborilmagan.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {classAnnouncements.map((ann) => {
                      const reads = announcementReads.filter((r) => r.announcementId === ann.id);
                      const isExpanded = expandedAnnId === ann.id;
                      return (
                        <div key={ann.id} className="py-4 space-y-2.5">
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="px-2 py-0.5 rounded-md bg-[#0A1E3D] text-white font-bold">
                                  {ann.className}
                                </span>
                                <span className="font-bold text-[#C69214]">{ann.category}</span>
                              </div>
                              <h4 className="text-sm font-bold text-slate-900">{ann.title}</h4>
                              <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                                {ann.message}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => setExpandedAnnId(isExpanded ? null : ann.id)}
                                className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-[#0A1E3D] hover:bg-slate-50 font-mono-num whitespace-nowrap"
                              >
                                O‘qigan ota-onalar: {reads.length}
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteClassAnnouncementByTeacher(profile, ann)}
                                className="p-1.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50"
                                title="E’lonni o‘chirish"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                          {isExpanded && (
                            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs">
                              {reads.length === 0 ? (
                                <p className="text-slate-500">Hali hech bir ota-ona tasdiqlamagan.</p>
                              ) : (
                                <div className="flex flex-wrap gap-2">
                                  {reads.map((r) => (
                                    <span
                                      key={r.id}
                                      className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold"
                                    >
                                      ✓ {r.parentName} ({r.studentName})
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3E: QO‘SHIMCHA DARSLAR / KONSULTATSIYA BOOKING        */}
      {/* ========================================================= */}
      {activeTab === 'consultations' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#0A1E3D] flex items-center gap-2">
                <CalendarPlus className="w-5 h-5 text-[#C69214]" />
                Qo‘shimcha dars / Konsultatsiya vaqtini e’lon qilish
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Haftalik bo‘sh soatlaringizni e’lon qiling — o‘quvchilar bir bosishda joy band qila oladi
              </p>
            </div>

            <form onSubmit={handleCreateConsultationSlot} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Fan</label>
                  <select
                    value={slotSubject}
                    onChange={(e) => setSlotSubject(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#0A1E3D] focus:outline-none"
                  >
                    {teacherAssignedSubjects.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Sana</label>
                  <input
                    type="date"
                    required
                    value={slotDate}
                    onChange={(e) => setSlotDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 font-mono-num focus:border-[#0A1E3D] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Boshlanishi</label>
                    <input
                      type="time"
                      required
                      value={slotStartTime}
                      onChange={(e) => setSlotStartTime(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 font-mono-num focus:border-[#0A1E3D] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Tugashi</label>
                    <input
                      type="time"
                      required
                      value={slotEndTime}
                      onChange={(e) => setSlotEndTime(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 font-mono-num focus:border-[#0A1E3D] focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Xona</label>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={slotRoom}
                      onChange={(e) => setSlotRoom(e.target.value)}
                      placeholder="305"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Maks. o‘quvchi</label>
                    <input
                      type="number"
                      min={1}
                      max={35}
                      required
                      value={slotMaxCapacity}
                      onChange={(e) => setSlotMaxCapacity(Math.max(1, Number(e.target.value) || 5))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 font-mono-num focus:border-[#0A1E3D] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 items-end">
                <div className="flex-1 w-full">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Konsultatsiya mavzusi / maqsadi
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={200}
                    value={slotTopic}
                    onChange={(e) => setSlotTopic(e.target.value)}
                    placeholder="Masalan: Murakkab tenglamalar va olimpiada masalalari tahlili"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting || teacherAssignedSubjects.length === 0}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A1E3D] text-white text-xs font-semibold hover:bg-[#133568] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <CalendarPlus className="w-4 h-4 text-[#F2BA1D]" />
                  {submitting ? 'Saqlanmoqda...' : 'Slotni e’lon qilish'}
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-bold text-[#0A1E3D]">
              E’lon qilingan qo‘shimcha darslar ({consultationSlots.length})
            </h3>
            {consultationSlots.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50 text-sm text-slate-500">
                Hozircha qo‘shimcha dars slotlari e’lon qilinmagan.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {consultationSlots.map((slot) => {
                  const slotBookings = consultationBookings.filter(
                    (b) => b.slotId === slot.id && b.status === 'booked'
                  );
                  const isExpanded = expandedSlotId === slot.id;
                  return (
                    <div key={slot.id} className="py-4 space-y-2.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="px-2 py-0.5 rounded-md bg-[#0A1E3D] text-white font-bold">
                              {slot.subject}
                            </span>
                            <span className="font-mono-num font-semibold text-[#C69214]">
                              {slot.date} · {slot.startTime}–{slot.endTime}
                            </span>
                            <span className="text-slate-600 font-semibold">{slot.room}-xona</span>
                          </div>
                          <h4 className="text-sm font-bold text-slate-900">{slot.topic}</h4>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setExpandedSlotId(isExpanded ? null : slot.id)}
                            className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-[#0A1E3D] hover:bg-slate-50 font-mono-num whitespace-nowrap"
                          >
                            Yozilganlar: {slotBookings.length}/{slot.maxCapacity}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteConsultationSlot(slot)}
                            className="p-1.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50"
                            title="Slotni o‘chirish"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      {isExpanded && (
                        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs">
                          {slotBookings.length === 0 ? (
                            <p className="text-slate-500">Hali hech bir o‘quvchi yozilmagan.</p>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {slotBookings.map((b) => (
                                <div
                                  key={b.id}
                                  className="px-3 py-2 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-2"
                                >
                                  <div>
                                    <p className="font-bold text-slate-900">{b.studentName}</p>
                                    <p className="text-slate-500 font-mono-num">
                                      {b.date} · {b.startTime}
                                    </p>
                                  </div>
                                  <span className="px-2 py-0.5 rounded bg-slate-100 text-[#0A1E3D] font-bold">
                                    {b.className}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3F: «SINF HAYOTI» LENTASI (CLASS STORIES)            */}
      {/* ========================================================= */}
      {activeTab === 'stories' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#0A1E3D] flex items-center gap-2">
                <Camera className="w-5 h-5 text-[#C69214]" />
                «Sinf hayoti» lentasiga yangilik joylash
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Sinfdagi qiziqarli darslar, tadbir suratlari va o‘quvchi yutuqlarini ota-ona va o‘quvchilar bilan bo‘lishing
              </p>
            </div>

            <form onSubmit={handleCreateClassStory} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Sinf</label>
                  <select
                    value={storyClassId}
                    onChange={(e) => setStoryClassId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#0A1E3D] focus:outline-none"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                        {c.homeroomTeacherId === profile.uid ? ' (Sinf rahbari)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Turkum</label>
                  <select
                    value={storyCategory}
                    onChange={(e) => setStoryCategory(e.target.value as ClassStory['category'])}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#0A1E3D] focus:outline-none"
                  >
                    <option value="Sinf hayoti">Sinf hayoti</option>
                    <option value="Yutuq">Yutuq</option>
                    <option value="Tadbir">Tadbir</option>
                    <option value="E’lon">E’lon</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Sarlavha</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={180}
                    value={storyTitle}
                    onChange={(e) => setStoryTitle(e.target.value)}
                    placeholder="Masalan: Bugungi loyiha himoyasi va g‘oliblar"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Xabar matni</label>
                <textarea
                  rows={3}
                  required
                  minLength={3}
                  maxLength={2000}
                  value={storyContent}
                  onChange={(e) => setStoryContent(e.target.value)}
                  placeholder="Sinf hayotidan qisqacha hikoya yoki tadbir tafsilotini yozing..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs font-semibold text-[#0A1E3D] hover:bg-slate-100 cursor-pointer">
                    <ImagePlus className="w-4 h-4 text-[#C69214]" />
                    {storyImageBusy ? 'Siqilmoqda...' : 'Surat yuklash (ixtiyoriy)'}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={storyImageBusy}
                      onChange={handleStoryImageUpload}
                      className="hidden"
                    />
                  </label>
                  {storyImageUrl && (
                    <div className="flex items-center gap-2">
                      <img
                        src={storyImageUrl}
                        alt="Yuklangan surat"
                        className="w-10 h-10 rounded-lg object-cover border border-slate-200"
                      />
                      <button
                        type="button"
                        onClick={() => setStoryImageUrl('')}
                        className="text-xs font-semibold text-red-600 hover:underline"
                      >
                        Olib tashlash
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting || storyImageBusy || classes.length === 0}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A1E3D] text-white text-xs font-semibold hover:bg-[#133568] disabled:opacity-50"
                >
                  <Camera className="w-4 h-4 text-[#F2BA1D]" />
                  {submitting ? 'Joylanmoqda...' : 'Lentaga joylash'}
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-bold text-[#0A1E3D]">
              Joylashgan postlar ({classStories.length})
            </h3>
            {classStories.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50 text-sm text-slate-500">
                Hozircha sinf hayoti postlari joylanmagan.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {classStories.map((story) => (
                  <div
                    key={story.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/50 overflow-hidden flex flex-col justify-between"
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
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-[#0A1E3D] text-white font-bold">
                              {story.className}
                            </span>
                            <span className="font-bold text-[#C69214]">{story.category}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteClassStory(story)}
                            className="p-1 rounded-lg text-red-600 hover:bg-red-50"
                            title="Postni o‘chirish"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <h4 className="text-sm font-bold text-slate-900">{story.title}</h4>
                        <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                          {story.content}
                        </p>
                      </div>
                    </div>
                    <div className="px-4 py-2.5 border-t border-slate-200/80 bg-white flex items-center justify-between text-xs font-mono-num text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                        ❤️ {story.heartCount || 0}
                      </span>
                      <span>👏 {story.clapCount || 0}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: BAHO VA BELGILAR TARIXI                            */}
      {/* ========================================================= */}
      {activeTab === 'history' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#0A1E3D]">Kiritilgan baholar va belgilar tarixi</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Siz qo‘ygan barcha baholar, 0 ballar va xulq-atvor yozuvlari
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex p-1 bg-slate-100 rounded-xl text-xs">
                {(
                  [
                    { id: 'all', label: 'Barchasi' },
                    { id: 'red_flags', label: `Qizil belgilar (${redFlagsCount})` },
                    { id: 'zeros', label: `0 ball (${scoreCounts.s0})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setHistoryFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap ${
                      historyFilter === tab.id
                        ? 'bg-white text-[#0A1E3D] shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="O‘quvchi, fan yoki sinf..."
                  className="pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs w-56 focus:border-[#0A1E3D] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="text-base font-bold text-[#0A1E3D]">
                  Baholar ({filteredGradesHistory.length})
                </h3>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={filteredGradesHistory.length === 0}
                    onClick={() => handleExportTeacherGrades('csv')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Excel (CSV)
                  </button>
                  <button
                    type="button"
                    disabled={filteredGradesHistory.length === 0}
                    onClick={() => handleExportTeacherGrades('pdf')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0A1E3D] hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    PDF yuklab olish
                  </button>
                </div>
              </div>
              {filteredGradesHistory.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  Ko‘rsatish uchun baholar topilmadi.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
                  {filteredGradesHistory.map((g) => (
                    <div key={g.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {g.studentName} · {g.className}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          {g.subject} · {g.date} ({g.lessonOrder}-dars)
                          {g.comment ? ` · ${g.comment}` : ''}
                        </p>
                      </div>
                      <span
                        className={`font-mono-num text-xs font-bold px-2.5 py-1 rounded-lg shrink-0 ${
                          g.score >= 4
                            ? 'bg-emerald-50 text-emerald-700'
                            : g.score === 0
                              ? 'bg-red-50 text-red-700'
                              : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {g.score} ball
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5">
              <h3 className="text-base font-bold text-[#0A1E3D] mb-3">
                Xulq-atvor belgilari ({filteredBehaviorsHistory.length})
              </h3>
              {filteredBehaviorsHistory.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  Ko‘rsatish uchun belgilar topilmadi.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
                  {filteredBehaviorsHistory.map((b) => (
                    <div key={b.id} className="py-3 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {b.studentName} · {b.className}
                        </p>
                        <span
                          className={`text-xs font-bold ${
                            b.severity === 'red_flag'
                              ? 'text-red-700'
                              : b.severity === 'warning'
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }`}
                        >
                          {b.severity === 'red_flag'
                            ? 'Qizil belgi'
                            : b.severity === 'warning'
                              ? 'Ogohlantirish'
                              : 'Ijobiy'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700">{b.reason}</p>
                      <p className="font-mono-num text-xs text-slate-500">{b.date}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 5: E’TIROZLAR                                         */}
      {/* ========================================================= */}
      {activeTab === 'appeals' && (
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-6">
          <h2 className="text-lg font-bold text-[#0A1E3D] mb-1">O‘quvchilar e’tirozlari</h2>
          <p className="text-sm text-slate-500 mb-5">
            Qo‘yilgan baho yoki xulq-atvor belgisi yuzasidan yuborilgan murojaatlarni ko‘rib chiqish
          </p>
          {appeals.length === 0 ? (
            <div className="py-12 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200">
              <MessageSquareWarning className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-600">E’tirozlar kelib tushmagan.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {appeals.map((a) => (
                <div
                  key={a.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-slate-900">
                      {a.studentName} ({a.className}) · {a.targetSummary}
                    </p>
                    <p className="text-xs text-slate-700">Sabab: {a.reason}</p>
                    {a.resolutionNote && (
                      <p className="text-xs text-slate-500">Xulosa: {a.resolutionNote}</p>
                    )}
                  </div>
                  <div className="shrink-0">
                    {a.status === 'pending' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setResolvingAppeal(a);
                          setResolutionNote('');
                          setRevisedScore(4);
                        }}
                        className="px-4 py-2 rounded-xl bg-[#0A1E3D] text-white text-xs font-semibold hover:bg-[#133568]"
                      >
                        Ko‘rib chiqish
                      </button>
                    ) : (
                      <span
                        className={`text-xs font-bold ${
                          a.status === 'approved' ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {a.status === 'approved' ? 'Qanoatlantirildi' : 'Rad etildi'}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 6: DARS JADVALI                                       */}
      {/* ========================================================= */}
      {activeTab === 'schedule' && (
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#0A1E3D]">Mening haftalik dars jadvalim</h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Administrator tomonidan biriktirilgan darslar jadvali — istalgan darsni bosib baholashga o‘ting
              </p>
            </div>
            <div className="inline-flex p-1 bg-slate-100 rounded-xl text-xs self-start">
              <button
                type="button"
                onClick={() => setScheduleView('weekly')}
                className={`px-3.5 py-1.5 rounded-lg font-semibold ${
                  scheduleView === 'weekly' ? 'bg-white text-[#0A1E3D] shadow-xs' : 'text-slate-600'
                }`}
              >
                Haftalik jadval
              </button>
              <button
                type="button"
                onClick={() => setScheduleView('daily')}
                className={`px-3.5 py-1.5 rounded-lg font-semibold ${
                  scheduleView === 'daily' ? 'bg-white text-[#0A1E3D] shadow-xs' : 'text-slate-600'
                }`}
              >
                Kunlik ko‘rinish
              </button>
            </div>
          </div>

          {schedules.length === 0 ? (
            <div className="py-12 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200">
              <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-600">
                Sizga biriktirilgan dars jadvali topilmadi.
              </p>
            </div>
          ) : scheduleView === 'weekly' ? (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="bg-[#0A1E3D] text-white text-xs font-semibold">
                    <th className="py-3 px-3.5 w-24 border-r border-white/10">Dars</th>
                    {DAYS_OF_WEEK.map((d) => (
                      <th key={d.value} className="py-3 px-3.5 border-r last:border-r-0 border-white/10">
                        {d.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {[1, 2, 3, 4, 5, 6, 7].map((order) => (
                    <tr key={order}>
                      <td className="py-3 px-3.5 bg-slate-50/80 border-r border-slate-200 align-top">
                        <p className="font-mono-num font-bold text-[#0A1E3D]">{order}-dars</p>
                        <p className="font-mono-num text-xs text-slate-500 mt-0.5">
                          {DEFAULT_LESSON_TIMES[order]?.start}
                        </p>
                      </td>
                      {DAYS_OF_WEEK.map((d) => {
                        const cell = schedules.find((s) => s.dayOfWeek === d.value && s.lessonOrder === order);
                        return (
                          <td key={d.value} className="p-2 border-r last:border-r-0 border-slate-200 align-top">
                            {cell ? (
                              <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 space-y-2 transition-colors hover:border-[#0A1E3D]/35">
                                <div className="space-y-0.5">
                                  <p className="font-bold text-[#0A1E3D]">{cell.className}</p>
                                  <p className="text-xs text-slate-700 truncate">{cell.subject}</p>
                                  <p className="font-mono-num text-[11px] font-semibold text-[#C69214]">
                                    {cell.room}-xona · {cell.startTime}
                                  </p>
                                  {cell.homework && (
                                    <p
                                      className="text-[10px] text-amber-900 bg-amber-50 border border-amber-200/80 rounded px-1.5 py-0.5 line-clamp-2 mt-1"
                                      title={cell.homework}
                                    >
                                      Vazifa: {cell.homework}
                                    </p>
                                  )}
                                </div>
                                <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-200/70">
                                  <button
                                    type="button"
                                    onClick={() => openGradingForLesson(cell)}
                                    className="flex-1 px-2 py-1 rounded-lg bg-[#0A1E3D] text-white text-[10px] font-bold hover:bg-[#133568] whitespace-nowrap"
                                  >
                                    Baholash
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openLessonHomeworkModal({
                                        classId: cell.classId,
                                        className: cell.className,
                                        subject: cell.subject,
                                        lessonOrder: cell.lessonOrder,
                                        scheduleId: cell.id,
                                        initialHomework: cell.homework,
                                      })
                                    }
                                    className="flex-1 px-2 py-1 rounded-lg bg-amber-100 text-[#0A1E3D] text-[10px] font-bold hover:bg-[#F2BA1D] whitespace-nowrap"
                                  >
                                    Uyga vazifa berish
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="h-14 flex items-center justify-center text-slate-300">—</div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {DAYS_OF_WEEK.map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => setSelectedScheduleDay(d.value)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                      selectedScheduleDay === d.value
                        ? 'bg-[#0A1E3D] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {schedules
                  .filter((s) => s.dayOfWeek === selectedScheduleDay)
                  .sort((a, b) => a.lessonOrder - b.lessonOrder)
                  .map((lesson) => (
                    <div
                      key={lesson.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-mono-num text-xs text-slate-500">
                          {lesson.lessonOrder}-dars · {lesson.startTime}–{lesson.endTime} · {lesson.room}-xona
                        </p>
                        <p className="text-base font-bold text-[#0A1E3D] mt-1">{lesson.subject}</p>
                        <p className="text-sm font-medium text-slate-700">{lesson.className} sinfi</p>
                        {lesson.homework && (
                          <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1 mt-2 line-clamp-2">
                            Uyga vazifa: {lesson.homework}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap sm:flex-col gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openGradingForLesson(lesson)}
                          className="px-3.5 py-2 rounded-xl bg-[#0A1E3D] text-white text-xs font-semibold hover:bg-[#133568] whitespace-nowrap"
                        >
                          Baholash
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openLessonHomeworkModal({
                              classId: lesson.classId,
                              className: lesson.className,
                              subject: lesson.subject,
                              lessonOrder: lesson.lessonOrder,
                              scheduleId: lesson.id,
                              initialHomework: lesson.homework,
                            })
                          }
                          className="px-3.5 py-2 rounded-xl bg-[#F2BA1D]/25 text-[#0A1E3D] text-xs font-bold hover:bg-[#F2BA1D]/45 whitespace-nowrap"
                        >
                          Uyga vazifa berish
                        </button>
                      </div>
                    </div>
                  ))}
                {schedules.filter((s) => s.dayOfWeek === selectedScheduleDay).length === 0 && (
                  <p className="text-sm text-slate-500 py-8 text-center col-span-full">
                    Tanlangan kunda darslar belgilanmagan.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 7: TADBIRLAR VA MUSOBAQALAR                           */}
      {/* ========================================================= */}
      {activeTab === 'events' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6">
            <h2 className="text-lg font-bold text-[#0A1E3D]">Maktab tadbirlari va musobaqalari</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              131-IDUMda o‘tkaziladigan barcha e’lon qilingan tadbirlar va o‘quvchilar ishtiroki holati
            </p>
          </div>

          {events.length === 0 ? (
            <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-14 text-center">
              <Sparkles className="w-9 h-9 text-slate-300 mx-auto mb-2.5" />
              <p className="text-base font-semibold text-slate-700">
                Hozircha e’lon qilingan tadbirlar mavjud emas.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {events.map((ev) => {
                const remainingSeats = Math.max(0, ev.totalCapacity - (ev.registeredCount || 0));
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setSelectedEvent(ev)}
                    className="group text-left bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden hover:border-[#0A1E3D]/40 hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                        <img
                          src={ev.imageUrl || campusFallbackImg}
                          alt={ev.title}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            if (e.currentTarget.src !== campusFallbackImg) {
                              e.currentTarget.src = campusFallbackImg;
                            }
                          }}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                        />
                      </div>
                      <div className="p-5 space-y-2">
                        <p className="text-xs text-slate-500 font-mono-num">
                          {ev.date} · {ev.time}
                        </p>
                        <h3 className="text-lg font-bold text-slate-900 line-clamp-2 group-hover:text-[#0A1E3D]">
                          {ev.title}
                        </h3>
                        <p className="text-xs text-slate-600 line-clamp-2">{ev.description}</p>
                      </div>
                    </div>
                    <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-500 truncate">{ev.location}</span>
                      <span className="font-mono-num font-semibold text-[#0A1E3D] shrink-0">
                        {remainingSeats} bo‘sh o‘rin
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 8: BILDIRISHNOMALAR                                   */}
      {/* ========================================================= */}
      {activeTab === 'notifications' && (
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-6">
          <div className="flex items-center gap-2 mb-1">
            <Bell className="w-5 h-5 text-[#C69214]" />
            <h2 className="text-lg font-bold text-[#0A1E3D]">Bildirishnomalar</h2>
          </div>
          <p className="text-sm text-slate-500 mb-5">
            Sinf rahbari ogohlantirishlari (ketma-ket 3 ta 0 ball), qizil belgilar va o‘quvchi e’tirozlari
          </p>
          {notifications.length === 0 ? (
            <div className="py-12 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200">
              <Bell className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-600">Bildirishnomalar yo‘q.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {notifications.map((n) => (
                <div key={n.id} className="py-4 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {n.type === 'zero_streak_alert' || n.type === 'red_flag_alert' ? (
                        <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                      ) : (
                        <Clock className="w-4 h-4 text-[#0A1E3D] shrink-0" />
                      )}
                      <p className="text-sm font-bold text-slate-900">{n.title}</p>
                      {!n.isRead && (
                        <span className="text-xs font-semibold text-[#C69214]">· Yangi</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{n.message}</p>
                  </div>
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(n)}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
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

      {/* ========================================================= */}
      {/* CHAT PANELI (O‘NG TOMONDAN CHIQADIGAN IXCHAM DRAWER)       */}
      {/* ========================================================= */}
      <TeacherChatWorkspace
        isOpen={chatDrawerOpen}
        onClose={() => setChatDrawerOpen(false)}
        profile={profile}
        homeroomClasses={homeroomClasses}
        students={students}
        homeroomMessages={homeroomChatMessages}
        classMessages={classChatMessages}
        readStates={chatReadStates}
        onFeedback={showBanner}
        onOpenStudentProfile={(studentUid) => {
          const st = students.find((s) => s.uid === studentUid);
          setProfileLookup({
            uid: studentUid,
            fallback: st
              ? {
                  uid: st.uid,
                  firstName: st.firstName,
                  lastName: st.lastName,
                  role: 'student',
                  className: st.className,
                }
              : {
                  uid: studentUid,
                  role: 'student',
                },
          });
        }}
      />

      {/* ========================================================= */}
      {/* TAB 9: PROFIL                                             */}
      {/* ========================================================= */}
      {activeTab === 'profile' && (
        <div className="space-y-6">
          <ProfilePanel
            currentUserAccount={profile}
            viewProfile={toOwnViewableProfile(profile)}
            isOwnProfile={true}
            extraStudentContent={
              <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-6 space-y-4">
                <h3 className="text-base font-bold text-[#0A1E3D] flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-[#C69214]" />
                  O‘qituvchi xizmat ma’lumotlari
                </h3>
                <dl className="divide-y divide-slate-100 text-sm">
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-slate-500">Mutaxassislik fani</dt>
                    <dd className="font-semibold text-slate-900">{profile.subject || 'Belgilanmagan'}</dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-slate-500">Biriktirilgan sinflar</dt>
                    <dd className="font-semibold text-slate-900">
                      {classes.length > 0 ? classes.map((c) => c.name).join(', ') : 'Biriktirilmagan'}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-slate-500">Sinf rahbarligi</dt>
                    <dd className="font-semibold text-slate-900">
                      {homeroomClasses.length > 0
                        ? homeroomClasses.map((c) => c.name).join(', ')
                        : 'Sinf rahbari emas'}
                    </dd>
                  </div>
                </dl>
              </div>
            }
          />
        </div>
      )}

      {/* ========================================================= */}
      {/* TOP-RIGHT HEADER PROFILE MODAL (PROFIL OYNASI)            */}
      {/* ========================================================= */}
      {ownProfileModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setOwnProfileModalOpen(false)}
        >
          <div
            className="bg-[#F8FAFC] rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-slate-200 shrink-0">
              <div>
                <h3 className="text-lg font-bold text-[#0A1E3D]">O‘qituvchi profili</h3>
                <p className="text-xs text-slate-500">
                  Profil rasmi, telefon raqami, Telegram username va qisqa ma’lumotni tahrirlash
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOwnProfileModalOpen(false)}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100"
                aria-label="Yopish"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              <ProfilePanel
                currentUserAccount={profile}
                viewProfile={toOwnViewableProfile(profile)}
                isOwnProfile={true}
              />
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* RIGHT-SIDE EVENT DETAIL DRAWER (TEACHER VIEW)             */}
      {/* ========================================================= */}
      {liveSelectedEvent && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/55 transition-opacity"
            onClick={() => setSelectedEvent(null)}
          />
          <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-[#0A1E3D]">Tadbir ma’lumotlari</h3>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Yopish"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="aspect-[16/10] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
                <img
                  src={liveSelectedEvent.imageUrl || campusFallbackImg}
                  alt={liveSelectedEvent.title}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    if (e.currentTarget.src !== campusFallbackImg) {
                      e.currentTarget.src = campusFallbackImg;
                    }
                  }}
                  className="w-full h-full object-cover"
                />
              </div>

              <div>
                <h4 className="text-xl font-bold text-slate-900">{liveSelectedEvent.title}</h4>
                <div className="mt-3 space-y-2 text-sm text-slate-700">
                  <p className="flex items-center gap-2 font-mono-num">
                    <Calendar className="w-4 h-4 text-[#C69214] shrink-0" />
                    <span>
                      {liveSelectedEvent.date} · {liveSelectedEvent.time}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#C69214] shrink-0" />
                    <span>{liveSelectedEvent.location}</span>
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-3">
                <div className="flex justify-between text-xs font-semibold text-slate-700">
                  <span>Jami qatnashuvchilar</span>
                  <span className="font-mono-num text-[#0A1E3D]">
                    {liveSelectedEvent.registeredCount || 0} / {liveSelectedEvent.totalCapacity}
                  </span>
                </div>
                <div className="flex justify-between text-xs font-semibold text-slate-700">
                  <span>Har bir sinf uchun limit</span>
                  <span className="font-mono-num text-[#0A1E3D]">
                    {liveSelectedEvent.perClassLimit} nafar
                  </span>
                </div>
                {homeroomClasses.map((hc) => (
                  <div key={hc.id} className="flex justify-between text-xs font-semibold text-slate-700 pt-1 border-t border-slate-200/80">
                    <span>{hc.name} sinfidan yozilganlar</span>
                    <span className="font-mono-num text-[#C69214]">
                      {(liveSelectedEvent.classCounts || {})[hc.id] || 0} / {liveSelectedEvent.perClassLimit}
                    </span>
                  </div>
                ))}
              </div>

              <div>
                <h5 className="text-xs font-bold text-slate-500 mb-1.5">Tadbir haqida</h5>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {liveSelectedEvent.description}
                </p>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* GRADING MODAL */}
      {gradingStudent && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-lg font-bold text-[#0A1E3D]">
                  Faollikni baholash: {gradingStudent.firstName} {gradingStudent.lastName}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {subjectInput || 'Fan biriktirilmagan'} · {lessonDate} · {lessonOrder}-dars
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGradingStudent(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveGrade} className="space-y-4">
              {gradingStudentDuplicate && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs flex items-start gap-2.5 leading-relaxed">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Dublikat cheklovi:</strong> {gradingStudent.lastName} {gradingStudent.firstName} uchun{' '}
                    <span className="font-mono-num font-semibold">{lessonDate}</span> sanasi va{' '}
                    <span className="font-mono-num font-semibold">{lessonOrder}-dars</span> tartibida allaqachon{' '}
                    <strong>{gradingStudentDuplicate.score} ball</strong> ({gradingStudentDuplicate.subject}) saqlangan. Bir sana va dars tartibiga qayta baho qo‘yib bo‘lmaydi.
                  </span>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Ballni tanlang (0 — qatnashmadi, 1–5 — faollik)
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {[0, 1, 2, 3, 4, 5].map((val) => (
                    <button
                      key={val}
                      type="button"
                      disabled={Boolean(gradingStudentDuplicate)}
                      onClick={() => setSelectedScore(val)}
                      className={`py-2.5 rounded-xl font-mono-num text-base font-bold border transition-colors disabled:opacity-50 ${
                        selectedScore === val
                          ? val === 0
                            ? 'bg-red-600 text-white border-red-600'
                            : 'bg-[#0A1E3D] text-white border-[#0A1E3D]'
                          : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Izoh (ixtiyoriy)
                </label>
                <textarea
                  rows={3}
                  maxLength={400}
                  disabled={Boolean(gradingStudentDuplicate)}
                  value={gradeComment}
                  onChange={(e) => setGradeComment(e.target.value)}
                  placeholder="Darsdagi javoblari va faolligi haqida..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none disabled:bg-slate-50"
                />
              </div>
              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setGradingStudent(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={submitting || Boolean(gradingStudentDuplicate) || !subjectInput.trim()}
                  className="px-4 py-2 rounded-xl bg-[#0A1E3D] text-white text-sm font-semibold hover:bg-[#133568] disabled:opacity-50"
                >
                  {submitting ? 'Saqlanmoqda...' : 'Saqlash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BEHAVIOR MODAL */}
      {behaviorStudent && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#0A1E3D]">
                Xulq-atvor belgisi: {behaviorStudent.firstName} {behaviorStudent.lastName}
              </h3>
              <button
                type="button"
                onClick={() => setBehaviorStudent(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveBehavior} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">Belgi turi</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setSeverity('positive')}
                    className={`py-2 px-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                      severity === 'positive'
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'border-slate-300 text-slate-700'
                    }`}
                  >
                    <Award className="w-3.5 h-3.5" />
                    Ijobiy
                  </button>
                  <button
                    type="button"
                    onClick={() => setSeverity('warning')}
                    className={`py-2 px-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                      severity === 'warning'
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'border-slate-300 text-slate-700'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    Ogohlantirish
                  </button>
                  <button
                    type="button"
                    onClick={() => setSeverity('red_flag')}
                    className={`py-2 px-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                      severity === 'red_flag'
                        ? 'bg-red-600 text-white border-red-600'
                        : 'border-slate-300 text-slate-700'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Qizil belgi
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Sabab / tavsif
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={2}
                  maxLength={500}
                  value={behaviorReason}
                  onChange={(e) => setBehaviorReason(e.target.value)}
                  placeholder="Masalan: Dars intizomini buzdi yoki olimpiada tayyorgarligida faol qatnashdi..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setBehaviorStudent(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-[#0A1E3D] text-white text-sm font-semibold hover:bg-[#133568] disabled:opacity-50"
                >
                  {submitting ? 'Saqlanmoqda...' : 'Saqlash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* APPEAL RESOLUTION MODAL */}
      {resolvingAppeal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#0A1E3D]">E’tirozni ko‘rib chiqish</h3>
              <button
                type="button"
                onClick={() => setResolvingAppeal(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm space-y-1 mb-4">
              <p className="font-bold text-slate-900">
                {resolvingAppeal.studentName} ({resolvingAppeal.className})
              </p>
              <p className="text-slate-700">{resolvingAppeal.targetSummary}</p>
              <p className="text-slate-600">Sabab: {resolvingAppeal.reason}</p>
            </div>
            <div className="space-y-4">
              {resolvingAppeal.targetType === 'grade' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Qanoatlantirilsa, yangi ball:
                  </label>
                  <select
                    value={revisedScore}
                    onChange={(e) => setRevisedScore(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#0A1E3D] focus:outline-none"
                  >
                    {[1, 2, 3, 4, 5].map((s) => (
                      <option key={s} value={s}>
                        {s} ball
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  O‘qituvchi xulosasi
                </label>
                <textarea
                  rows={3}
                  required
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  placeholder="Qabul qilingan qaror izohini kiriting..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={submitting || !resolutionNote.trim()}
                  onClick={() => handleResolveAppeal('rejected')}
                  className="px-4 py-2 rounded-xl border border-red-300 text-red-700 text-xs font-semibold hover:bg-red-50 disabled:opacity-50"
                >
                  Rad etish
                </button>
                <button
                  type="button"
                  disabled={submitting || !resolutionNote.trim()}
                  onClick={() => handleResolveAppeal('approved')}
                  className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-600 disabled:opacity-50"
                >
                  Qanoatlantirish
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DAILY ATTENDANCE CONFIRMATION MODAL */}
      {attConfirmOpen && activeAttClass && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#0A1E3D]">Davomatni saqlashni tasdiqlang</h3>
              <button
                type="button"
                onClick={() => setAttConfirmOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm space-y-2">
              <p className="font-bold text-slate-900">
                {activeAttClass.name} sinfi · {attDate}
              </p>
              <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs font-semibold">
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 py-2 text-emerald-800">
                  Keldi: {attSummary.present}
                </div>
                <div className="rounded-xl bg-red-50 border border-red-200 py-2 text-red-700">
                  Kelmadi: {attSummary.absent}
                </div>
                <div className="rounded-xl bg-amber-50 border border-amber-200 py-2 text-amber-800">
                  Sababli: {attSummary.excused}
                </div>
              </div>
              {attExistingSavedCount > 0 && (
                <p className="text-xs text-slate-600 pt-1">
                  Ushbu sana uchun avval saqlangan kunlik davomat mavjud. Tasdiqlasangiz, mavjud yozuv yangilanadi va o‘zgarish tarixga yoziladi.
                </p>
              )}
            </div>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setAttConfirmOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Bekor qilish
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmSaveAttendance}
                className="px-4 py-2 rounded-xl bg-[#0A1E3D] text-white text-sm font-semibold hover:bg-[#133568] disabled:opacity-50"
              >
                {submitting ? 'Saqlanmoqda...' : 'Tasdiqlash va saqlash'}
              </button>
            </div>
          </div>
        </div>
      )}

      {inspectingExcuse && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0A1E3D]">
                Ota-ona yuborgan ma’lumotnoma (Spravka)
              </h3>
              <button
                type="button"
                onClick={() => setInspectingExcuse(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs space-y-1.5">
              <p className="font-bold text-sm text-[#0A1E3D]">
                {inspectingExcuse.studentName} ({inspectingExcuse.className})
              </p>
              <p className="text-slate-600">
                Ota-ona: <strong className="text-slate-900">{inspectingExcuse.parentName}</strong>
              </p>
              <p className="font-mono-num text-slate-600">
                Sana: {inspectingExcuse.dateFrom}
                {inspectingExcuse.dateTo && inspectingExcuse.dateTo !== inspectingExcuse.dateFrom
                  ? ` — ${inspectingExcuse.dateTo}`
                  : ''}
              </p>
              <p className="font-semibold text-[#C69214]">
                Sabab turi: {inspectingExcuse.reasonCategory}
              </p>
              {inspectingExcuse.attachmentNote && (
                <p className="text-slate-600">Hujjat: {inspectingExcuse.attachmentNote}</p>
              )}
              <p className="text-slate-800 pt-1.5 border-t border-slate-200 leading-relaxed">
                {inspectingExcuse.reasonText}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={excuseBusyId === inspectingExcuse.id}
                onClick={() => handleResolveExcuse(inspectingExcuse, 'rejected')}
                className="px-4 py-2 rounded-xl border border-red-300 text-red-700 text-xs font-semibold hover:bg-red-50 disabled:opacity-50"
              >
                Rad etish
              </button>
              <button
                type="button"
                disabled={excuseBusyId === inspectingExcuse.id}
                onClick={() => handleResolveExcuse(inspectingExcuse, 'approved')}
                className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-600 disabled:opacity-50"
              >
                Tasdiqlash (Sababli)
              </button>
            </div>
          </div>
        </div>
      )}

      {lessonHwModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#0A1E3D]">Darsga uyga vazifa berish</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lessonHwModal.className} · {lessonHwModal.subject} · {lessonHwModal.lessonOrder}-dars
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLessonHwModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveLessonHomework} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Uyga vazifa topshirig‘i *
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={2}
                  maxLength={500}
                  value={lessonHwText}
                  onChange={(e) => setLessonHwText(e.target.value)}
                  placeholder="Masalan: §14-mavzuni o‘qish va 128–134-misollarni daftar yuzida ishlash..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Topshirish muddati (Deadline) *
                  </label>
                  <input
                    type="date"
                    required
                    value={lessonHwDueDate}
                    onChange={(e) => setLessonHwDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Konspekt / Material nomi (ixtiyoriy)
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={lessonHwMaterialTitle}
                    onChange={(e) => setLessonHwMaterialTitle(e.target.value)}
                    placeholder="Masalan: 14-dars slayd va misollar"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Konspekt / Slayd havolasi (ixtiyoriy, https://...)
                </label>
                <input
                  type="url"
                  maxLength={500}
                  value={lessonHwMaterialUrl}
                  onChange={(e) => setLessonHwMaterialUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setLessonHwModal(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-[#0A1E3D] text-[#F2BA1D] text-xs font-extrabold hover:bg-[#133568] disabled:opacity-50"
                >
                  {submitting ? 'Saqlanmoqda...' : 'Saqlash va jadvalga qo‘shish'}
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
