import React, { useEffect, useMemo, useRef, useState } from 'react';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowUpDown,
  Award,
  Bell,
  BookOpen,
  Calendar,
  CalendarCheck,
  Camera,
  Check,
  CheckCircle2,
  Coins,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Gift,
  GraduationCap,
  Heart,
  History,
  ImagePlus,
  KeyRound,
  LayoutDashboard,
  Library,
  Link2,
  Lock,
  MailCheck,
  MessageSquareHeart,
  Newspaper,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings,
  ShieldAlert,
  Sparkles,
  Store,
  Trash2,
  Upload,
  User as UserIcon,
  UserCheck,
  UserPlus,
  Users,
  UsersRound,
  X,
} from 'lucide-react';
import campusFallbackImg from '../../assets/images/school_campus_architecture_1795146728566.jpg';
import { Layout, NavItem } from '../../components/Layout';
import { ProfilePanel } from '../../components/ProfilePanel';
import { ClassPopulationChart, GradeDistributionChart } from '../../components/SchoolCharts';
import {
  ProfileLookupTarget,
  UserProfileModal,
  toOwnViewableProfile,
} from '../../components/UserProfileModal';
import { OperationType, auth, db, handleFirestoreError } from '../../firebase/config';
import {
  addRosterStudentByAdmin,
  approveOrRejectParentByAdmin,
  approveOrRejectStudent,
  assignStudentToClassByAdmin,
  compressImageFileToDataUrl,
  createClassStoryByStaff,
  createGradesBackupByAdmin,
  createInspectorWithPasswordByAdmin,
  createPdfBlobUrl,
  createTeacherGoogleInviteByAdmin,
  createTeacherWithPasswordByAdmin,
  deleteClassByAdmin,
  deleteClassStoryByStaff,
  deleteInspectorByAdmin,
  deleteLibraryBookByAdmin,
  deleteRewardItemByAdmin,
  deleteRosterStudentByAdmin,
  deleteScheduleEntryByAdmin,
  deleteSchoolEventByAdmin,
  deleteSchoolNewsByAdmin,
  deleteTeacherByAdmin,
  dismissInspectorCaseByAdmin,
  ensureClass10BSeeded,
  ensureClass10BWedSatScheduleSeeded,
  ensureLibraryBooksSeededByAdmin,
  ensureRewardItemsSeededByAdmin,
  ensureStandardClassesSeeded,
  formatFirestoreErrorUz,
  forwardCaseToInspectorByAdmin,
  markNotificationRead,
  readPdfFileAsDataUrl,
  refreshCurrentUserVerification,
  removeEventRegistrationByAdmin,
  replyTrustBoxMessage,
  resetAllGradesByAdmin,
  resolveAppealByStaff,
  resolveLibraryReservationByAdmin,
  resolveParentExcuseRequest,
  resolvePasswordResetRequestByAdmin,
  saveClassByAdmin,
  saveDailyAttendanceRecords,
  saveLibraryBookByAdmin,
  saveRewardItemByAdmin,
  saveScheduleEntryByAdmin,
  saveSchoolEventByAdmin,
  saveSchoolNewsByAdmin,
  saveSchoolSettingsByAdmin,
  sendVerificationEmailToCurrentUser,
  signOutAccount,
  syncAllStudentRankingsByAdmin,
  syncPublicSchoolStatsIfChanged,
  toggleLibraryBookPublishByAdmin,
  triggerJsonDownload,
  TELEGRAM_CHANNEL_HANDLE,
  TELEGRAM_CHANNEL_URL,
  fetchTelegramFeed,
  formatLocalizedNewsDate,
  syncTelegramPostsToFirestoreByAdmin,
  toggleTelegramPostAchievementByAdmin,
  updateGradeByStaff,
  updateInspectorByAdmin,
  updateRewardRedemptionStatus,
  updateRosterStudentByAdmin,
  updateTeacherByAdmin,
} from '../../services/schoolService';
import {
  AppealRecord,
  AttendanceRecord,
  AttendanceStatus,
  AuditLog,
  BehaviorLog,
  ClassStory,
  DAYS_OF_WEEK,
  DEFAULT_LESSON_TIMES,
  EventRegistration,
  GradeRecord,
  InspectorAction,
  InspectorCase,
  LibraryBook,
  LibraryQuizQuestion,
  LibraryReadRecord,
  LibraryReservation,
  NotificationItem,
  ParentExcuseRequest,
  PasswordResetRequest,
  ResetGradesResult,
  RewardItem,
  RewardRedemption,
  RewardRedemptionStatus,
  ScheduleEntry,
  SchoolClass,
  SchoolEvent,
  SchoolNews,
  SchoolSettings,
  StudentRanking,
  StudentRoster,
  TeacherPublic,
  TelegramPostItem,
  TrustBoxMessage,
  TrustBoxStatus,
  UserAccount,
} from '../../types/school';
import { exportToExcelCsv, exportToPrintablePdf } from '../../utils/exportUtils';

interface AdminPortalProps {
  profile: UserAccount;
}

const getMillis = (ts?: { toMillis?: () => number }) => (ts?.toMillis ? ts.toMillis() : 0);

export const AdminPortal: React.FC<AdminPortalProps> = ({ profile }) => {
  const [activeTab, setActiveTab] = useState('overview');

  const [users, setUsers] = useState<UserAccount[]>([]);
  const [teachers, setTeachers] = useState<TeacherPublic[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [roster, setRoster] = useState<StudentRoster[]>([]);
  const [schedules, setSchedules] = useState<ScheduleEntry[]>([]);
  const [grades, setGrades] = useState<GradeRecord[]>([]);
  const [behaviors, setBehaviors] = useState<BehaviorLog[]>([]);
  const [appeals, setAppeals] = useState<AppealRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [inspectorCases, setInspectorCases] = useState<InspectorCase[]>([]);
  const [inspectorActions, setInspectorActions] = useState<InspectorAction[]>([]);
  const [rankings, setRankings] = useState<StudentRanking[]>([]);
  const [events, setEvents] = useState<SchoolEvent[]>([]);
  const [eventRegistrations, setEventRegistrations] = useState<EventRegistration[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [schoolNews, setSchoolNews] = useState<SchoolNews[]>([]);
  const [passwordResetRequests, setPasswordResetRequests] = useState<PasswordResetRequest[]>([]);
  const [parentExcuses, setParentExcuses] = useState<ParentExcuseRequest[]>([]);
  const [trustBoxMessages, setTrustBoxMessages] = useState<TrustBoxMessage[]>([]);
  const [rewardRedemptions, setRewardRedemptions] = useState<RewardRedemption[]>([]);
  const [rewardItems, setRewardItems] = useState<RewardItem[]>([]);
  const [classStories, setClassStories] = useState<ClassStory[]>([]);
  const [libraryBooks, setLibraryBooks] = useState<LibraryBook[]>([]);
  const [libraryReads, setLibraryReads] = useState<LibraryReadRecord[]>([]);
  const [libraryReservations, setLibraryReservations] = useState<LibraryReservation[]>([]);
  const rankingsSyncTimerRef = useRef<number | null>(null);
  const lastRankingsSignatureRef = useRef<string>('');
  const publicStatsSyncTimerRef = useRef<number | null>(null);
  const lastPublicStatsSigRef = useRef<string>('');

  // Overview filters & Inspector Case Verification Modal
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread' | 'alerts'>('all');
  const [notifSearch, setNotifSearch] = useState('');
  const [reviewingCase, setReviewingCase] = useState<InspectorCase | null>(null);
  const [caseDecisionMode, setCaseDecisionMode] = useState<'forward' | 'dismiss'>('forward');
  const [selectedInspectorUid, setSelectedInspectorUid] = useState('');
  const [officialNote, setOfficialNote] = useState('');

  // Class Management & Embedded Timetable state
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [classSearch, setClassSearch] = useState('');
  const [classSubTab, setClassSubTab] = useState<'schedule' | 'students' | 'teachers'>('schedule');
  const [scheduleViewMode, setScheduleViewMode] = useState<'matrix' | 'day'>('matrix');
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [classModalOpen, setClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<SchoolClass | null>(null);
  const [clsName, setClsName] = useState('');
  const [clsGradeLevel, setClsGradeLevel] = useState<number>(9);
  const [clsYear, setClsYear] = useState('2026-2027');
  const [clsRoom, setClsRoom] = useState('');
  const [clsHomeroomId, setClsHomeroomId] = useState('');
  const [clsTeacherIds, setClsTeacherIds] = useState<string[]>([]);

  // Schedule entry modal
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<ScheduleEntry | null>(null);
  const [schDay, setSchDay] = useState<number>(1);
  const [schOrder, setSchOrder] = useState<number>(1);
  const [schStart, setSchStart] = useState('08:30');
  const [schEnd, setSchEnd] = useState('09:15');
  const [schSubject, setSchSubject] = useState('');
  const [schTeacherId, setSchTeacherId] = useState('');
  const [schRoom, setSchRoom] = useState('');
  const [schHomework, setSchHomework] = useState('');

  // Users Management state (Pending, All Students, Parents, Inspectors, Password Reset Requests)
  const [usersSubTab, setUsersSubTab] = useState<'pending' | 'students' | 'parents' | 'inspectors' | 'reset_requests'>('pending');
  const [userSearch, setUserSearch] = useState('');
  const [studentClassFilter, setStudentClassFilter] = useState('all');
  const [studentStatusFilter, setStudentStatusFilter] = useState<'all' | 'approved' | 'pending' | 'rejected'>('all');
  const [rejectingStudent, setRejectingStudent] = useState<UserAccount | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [approvingParent, setApprovingParent] = useState<UserAccount | null>(null);
  const [selectedChildStudentUid, setSelectedChildStudentUid] = useState('');
  const [rejectingParent, setRejectingParent] = useState<UserAccount | null>(null);
  const [parentRejectReason, setParentRejectReason] = useState('');
  const [resolvingResetReq, setResolvingResetReq] = useState<PasswordResetRequest | null>(null);
  const [resetResolutionNote, setResetResolutionNote] = useState('');
  const [resetDecisionStatus, setResetDecisionStatus] = useState<'resolved' | 'rejected'>('resolved');

  // Inspector CRUD modal
  const [inspectorModalOpen, setInspectorModalOpen] = useState(false);
  const [editingInspector, setEditingInspector] = useState<UserAccount | null>(null);
  const [inspectorCreateMethod, setInspectorCreateMethod] = useState<'credentials' | 'google'>('credentials');
  const [insFirstName, setInsFirstName] = useState('');
  const [insLastName, setInsLastName] = useState('');
  const [insTelegram, setInsTelegram] = useState('');
  const [insLogin, setInsLogin] = useState('');
  const [insPassword, setInsPassword] = useState('');
  const [insGoogleEmail, setInsGoogleEmail] = useState('');
  const [insIsActive, setInsIsActive] = useState(true);

  // Teacher tab & modal
  const [teacherSearch, setTeacherSearch] = useState('');
  const [teacherStatusFilter, setTeacherStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [teacherModalOpen, setTeacherModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<TeacherPublic | null>(null);
  const [teacherCreateMethod, setTeacherCreateMethod] = useState<'credentials' | 'google'>('credentials');
  const [tFirstName, setTFirstName] = useState('');
  const [tLastName, setTLastName] = useState('');
  const [tSubject, setTSubject] = useState('');
  const [tTelegram, setTTelegram] = useState('');
  const [tLogin, setTLogin] = useState('');
  const [tPassword, setTPassword] = useState('');
  const [tGoogleEmail, setTGoogleEmail] = useState('');
  const [tIsActive, setTIsActive] = useState(true);

  // Assign / Roster Student CRUD modals & Approve-Link modal
  const [assignStudentId, setAssignStudentId] = useState('');
  const [rosterSearch, setRosterSearch] = useState('');
  const [rosterModalOpen, setRosterModalOpen] = useState(false);
  const [editingRosterStudent, setEditingRosterStudent] = useState<StudentRoster | null>(null);
  const [rLastName, setRLastName] = useState('');
  const [rFirstName, setRFirstName] = useState('');
  const [rOrderNumber, setROrderNumber] = useState('');
  const [rClassId, setRClassId] = useState('');
  const [rNotes, setRNotes] = useState('');
  const [deletingRosterStudent, setDeletingRosterStudent] = useState<StudentRoster | null>(null);
  const [approvingPendingStudent, setApprovingPendingStudent] = useState<UserAccount | null>(null);
  const [selectedLinkRosterUid, setSelectedLinkRosterUid] = useState('');
  const seedStartedRef = useRef(false);

  // Monitoring & History sub-tab
  const [monitoringSubTab, setMonitoringSubTab] = useState<
    'grades' | 'behavior' | 'appeals' | 'cases' | 'trust_box' | 'rewards' | 'audit'
  >('grades');
  const [monitoringSearch, setMonitoringSearch] = useState('');
  const [gradeSortAsc, setGradeSortAsc] = useState(false);
  const [editingGrade, setEditingGrade] = useState<GradeRecord | null>(null);
  const [editGradeScore, setEditGradeScore] = useState(5);
  const [editGradeComment, setEditGradeComment] = useState('');
  const [trustReplyDraft, setTrustReplyDraft] = useState<Record<string, string>>({});
  const [trustStatusDraft, setTrustStatusDraft] = useState<Record<string, TrustBoxStatus>>({});
  const [trustBusyId, setTrustBusyId] = useState<string | null>(null);
  const [rewardBusyId, setRewardBusyId] = useState<string | null>(null);
  const [excuseBusyId, setExcuseBusyId] = useState<string | null>(null);

  // Settings state
  const [settingSchoolName, setSettingSchoolName] = useState('131-IDUM (Ixtisoslashtirilgan davlat umumta’lim maktabi)');
  const [settingYear, setSettingYear] = useState('2026-2027');
  const [settingRedFlags, setSettingRedFlags] = useState(3);
  const [settingZeroStreak, setSettingZeroStreak] = useState(3);

  // Grading system reset & backup modal state
  const [resetGradesModalOpen, setResetGradesModalOpen] = useState(false);
  const [resetConfirmWord, setResetConfirmWord] = useState('');
  const [resetConfirmChecked, setResetConfirmChecked] = useState(false);
  const [lastGradesResetResult, setLastGradesResetResult] = useState<ResetGradesResult | null>(null);

  // Events CRUD & Participants modal state
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<SchoolEvent | null>(null);
  const [evTitle, setEvTitle] = useState('');
  const [evDesc, setEvDesc] = useState('');
  const [evImageUrl, setEvImageUrl] = useState('');
  const [evDate, setEvDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [evTime, setEvTime] = useState('14:00');
  const [evLocation, setEvLocation] = useState('');
  const [evTotalCapacity, setEvTotalCapacity] = useState(50);
  const [evPerClassLimit, setEvPerClassLimit] = useState(5);
  const [evIsPublished, setEvIsPublished] = useState(true);
  const [evImageUploading, setEvImageUploading] = useState(false);
  const [participantsEvent, setParticipantsEvent] = useState<SchoolEvent | null>(null);

  // Admin Attendance management state
  const [attClassId, setAttClassId] = useState('');
  const [attDate, setAttDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [attDraft, setAttDraft] = useState<
    Record<string, { status: AttendanceStatus | null; note: string }>
  >({});
  const [attWarningMsg, setAttWarningMsg] = useState<string | null>(null);
  const [attConfirmOpen, setAttConfirmOpen] = useState(false);
  const [profileLookup, setProfileLookup] = useState<ProfileLookupTarget | null>(null);

  // School News CRUD modal state
  const [newsModalOpen, setNewsModalOpen] = useState(false);
  const [editingNews, setEditingNews] = useState<SchoolNews | null>(null);
  const [nwTitle, setNwTitle] = useState('');
  const [nwCategory, setNwCategory] = useState('Yangilik');
  const [nwPublishedDate, setNwPublishedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [nwImageUrl, setNwImageUrl] = useState('');
  const [nwSummary, setNwSummary] = useState('');
  const [nwContent, setNwContent] = useState('');
  const [nwIsPublished, setNwIsPublished] = useState(true);
  const [nwImageUploading, setNwImageUploading] = useState(false);

  // Telegram channel showcase and Firestore sync state
  const [tgPosts, setTgPosts] = useState<TelegramPostItem[]>([]);
  const [tgLoading, setTgLoading] = useState(false);
  const [tgSyncBusy, setTgSyncBusy] = useState(false);
  const [tgPinBusyId, setTgPinBusyId] = useState<string | null>(null);
  const [tgStatusMsg, setTgStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // E-Kutubxona (PDF Library) CRUD & Preview state
  const [libSearch, setLibSearch] = useState('');
  const [libCategoryFilter, setLibCategoryFilter] = useState<'all' | 'textbook' | 'fiction' | 'olympiad'>('all');
  const [libModalOpen, setLibModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<LibraryBook | null>(null);
  const [lbTitle, setLbTitle] = useState('');
  const [lbAuthor, setLbAuthor] = useState('');
  const [lbCategory, setLbCategory] = useState<'textbook' | 'fiction' | 'olympiad'>('textbook');
  const [lbGradeLabel, setLbGradeLabel] = useState('10-sinf');
  const [lbSubject, setLbSubject] = useState('');
  const [lbPagesCount, setLbPagesCount] = useState(120);
  const [lbTotalCopies, setLbTotalCopies] = useState(5);
  const [lbQuizQuestions, setLbQuizQuestions] = useState<LibraryQuizQuestion[]>([
    { question: '', options: ['', '', ''], correctIndex: 0 },
    { question: '', options: ['', '', ''], correctIndex: 0 },
    { question: '', options: ['', '', ''], correctIndex: 0 },
  ]);
  const [lbDescription, setLbDescription] = useState('');
  const [lbChaptersText, setLbChaptersText] = useState('');
  const [lbSourceType, setLbSourceType] = useState<'upload' | 'url'>('upload');
  const [lbPdfUrl, setLbPdfUrl] = useState('');
  const [lbFileName, setLbFileName] = useState('');
  const [lbFileSizeKb, setLbFileSizeKb] = useState(0);
  const [lbIsPublished, setLbIsPublished] = useState(true);
  const [lbPdfUploading, setLbPdfUploading] = useState(false);
  const [lbModalError, setLbModalError] = useState<string | null>(null);
  const [previewingBook, setPreviewingBook] = useState<LibraryBook | null>(null);
  const [confirmDeleteBook, setConfirmDeleteBook] = useState<LibraryBook | null>(null);
  const [resolvingResId, setResolvingResId] = useState<string | null>(null);

  // Admin Coin Store CRUD state
  const [storeModalOpen, setStoreModalOpen] = useState(false);
  const [editingReward, setEditingReward] = useState<RewardItem | null>(null);
  const [rwTitle, setRwTitle] = useState('');
  const [rwDescription, setRwDescription] = useState('');
  const [rwCostCoins, setRwCostCoins] = useState(100);
  const [rwStock, setRwStock] = useState(15);
  const [rwCategory, setRwCategory] = useState<RewardItem['category']>('gift');
  const [rwIconName, setRwIconName] = useState('Gift');
  const [rwImageUrl, setRwImageUrl] = useState('');
  const [rwIsActive, setRwIsActive] = useState(true);
  const [rwImageUploading, setRwImageUploading] = useState(false);
  const [rwModalError, setRwModalError] = useState<string | null>(null);
  const [confirmDeleteReward, setConfirmDeleteReward] = useState<RewardItem | null>(null);

  // Class Stories (Sinf hayoti) state
  const [storyClassId, setStoryClassId] = useState('all');
  const [storyCategory, setStoryCategory] = useState('Sinf hayoti');
  const [storyTitle, setStoryTitle] = useState('');
  const [storyContent, setStoryContent] = useState('');
  const [storyImageUrl, setStoryImageUrl] = useState('');
  const [storyImageBusy, setStoryImageBusy] = useState(false);

  const previewPdfTarget = useMemo(
    () => (previewingBook ? createPdfBlobUrl(previewingBook.pdfUrl) : null),
    [previewingBook]
  );

  useEffect(() => {
    return () => {
      if (previewPdfTarget?.revoke) {
        URL.revokeObjectURL(previewPdfTarget.url);
      }
    };
  }, [previewPdfTarget]);

  const [submitting, setSubmitting] = useState(false);
  const [emailVerifiedState, setEmailVerifiedState] = useState<boolean>(() =>
    Boolean(auth.currentUser?.emailVerified)
  );
  const [emailVerifyBusy, setEmailVerifyBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (seedStartedRef.current) return;
    seedStartedRef.current = true;
    (async () => {
      try {
        await ensureStandardClassesSeeded(profile);
        await ensureLibraryBooksSeededByAdmin(profile);
        await ensureRewardItemsSeededByAdmin(profile);
        const res = await ensureClass10BSeeded(profile);
        if (res.classId) {
          setSelectedClassId((prev) => prev || res.classId);
        }
        const schedRes = await ensureClass10BWedSatScheduleSeeded(profile);
        if (schedRes.classId) {
          setSelectedClassId((prev) => prev || schedRes.classId);
        }
        if (schedRes.seeded && schedRes.count > 0) {
          setFeedback({
            type: 'success',
            text: `10-B sinfining Chorshanba–Shanba kunlari uchun ${schedRes.count} ta dars jadvali Firestore bazasiga saqlandi (Dushanba va Seshanba o‘zgarishsiz qoldi).`,
          });
          setTimeout(() => setFeedback(null), 6000);
        } else if (res.seeded && res.count > 0) {
          setFeedback({
            type: 'success',
            text: `10-B sinfining ${res.count} ta boshlang‘ich o‘quvchi yozuvi Firestore bazasiga yuklandi.`,
          });
          setTimeout(() => setFeedback(null), 6000);
        }
      } catch {
        // Error already surfaced via handleFirestoreError
      }
    })();
  }, [profile]);

  useEffect(() => {
    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(
        collection(db, 'users'),
        (snap) =>
          setUsers(
            snap.docs
              .map((d) => d.data() as UserAccount)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'users')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'teachers_public'),
        (snap) =>
          setTeachers(
            snap.docs
              .map((d) => d.data() as TeacherPublic)
              .sort((a, b) => a.lastName.localeCompare(b.lastName))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'teachers_public')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'classes'),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as SchoolClass)
            .sort((a, b) => a.gradeLevel - b.gradeLevel || a.name.localeCompare(b.name));
          setClasses(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'classes')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'students_roster'),
        (snap) =>
          setRoster(
            snap.docs
              .map((d) => d.data() as StudentRoster)
              .sort(
                (a, b) =>
                  (a.orderNumber ?? 9999) - (b.orderNumber ?? 9999) ||
                  a.lastName.localeCompare(b.lastName) ||
                  a.firstName.localeCompare(b.firstName)
              )
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'students_roster')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'schedules'),
        (snap) =>
          setSchedules(
            snap.docs
              .map((d) => d.data() as ScheduleEntry)
              .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.lessonOrder - b.lessonOrder)
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'schedules')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'grades'),
        (snap) =>
          setGrades(
            snap.docs
              .map((d) => d.data() as GradeRecord)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'grades')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'behavior_logs'),
        (snap) =>
          setBehaviors(
            snap.docs
              .map((d) => d.data() as BehaviorLog)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'behavior_logs')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'appeals'),
        (snap) =>
          setAppeals(
            snap.docs
              .map((d) => d.data() as AppealRecord)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'appeals')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'notifications'),
        (snap) =>
          setNotifications(
            snap.docs
              .map((d) => d.data() as NotificationItem)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'audit_logs'),
        (snap) =>
          setAuditLogs(
            snap.docs
              .map((d) => d.data() as AuditLog)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'audit_logs')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'inspector_cases'),
        (snap) =>
          setInspectorCases(
            snap.docs
              .map((d) => d.data() as InspectorCase)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'inspector_cases')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'inspector_actions'),
        (snap) =>
          setInspectorActions(
            snap.docs
              .map((d) => d.data() as InspectorAction)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'inspector_actions')
      )
    );

    unsubs.push(
      onSnapshot(
        doc(db, 'school_settings', 'main'),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data() as SchoolSettings;
            setSettingSchoolName(data.schoolName);
            setSettingYear(data.academicYear);
            setSettingRedFlags(data.redFlagThreshold);
            setSettingZeroStreak(data.zeroStreakThreshold);
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'school_settings/main')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'student_rankings'),
        (snap) => setRankings(snap.docs.map((d) => d.data() as StudentRanking)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'student_rankings')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'events'),
        (snap) =>
          setEvents(
            snap.docs
              .map((d) => d.data() as SchoolEvent)
              .sort((a, b) => a.date.localeCompare(b.date) || getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'events')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'event_registrations'),
        (snap) =>
          setEventRegistrations(
            snap.docs
              .map((d) => d.data() as EventRegistration)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'event_registrations')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'attendance'),
        (snap) =>
          setAttendanceRecords(
            snap.docs
              .map((d) => d.data() as AttendanceRecord)
              .sort((a, b) => b.date.localeCompare(a.date) || getMillis(b.updatedAt) - getMillis(a.updatedAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'attendance')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'school_news'),
        (snap) =>
          setSchoolNews(
            snap.docs
              .map((d) => d.data() as SchoolNews)
              .sort(
                (a, b) =>
                  b.publishedDate.localeCompare(a.publishedDate) ||
                  getMillis(b.createdAt) - getMillis(a.createdAt)
              )
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'school_news')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'password_reset_requests'),
        (snap) =>
          setPasswordResetRequests(
            snap.docs
              .map((d) => d.data() as PasswordResetRequest)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'password_reset_requests')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'parent_excuse_requests'),
        (snap) =>
          setParentExcuses(
            snap.docs
              .map((d) => d.data() as ParentExcuseRequest)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'parent_excuse_requests')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'trust_box_messages'),
        (snap) =>
          setTrustBoxMessages(
            snap.docs
              .map((d) => d.data() as TrustBoxMessage)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'trust_box_messages')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'reward_redemptions'),
        (snap) =>
          setRewardRedemptions(
            snap.docs
              .map((d) => d.data() as RewardRedemption)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'reward_redemptions')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'library_books'),
        (snap) =>
          setLibraryBooks(
            snap.docs
              .map((d) => d.data() as LibraryBook)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt) || a.title.localeCompare(b.title))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'library_books')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'library_reads'),
        (snap) =>
          setLibraryReads(
            snap.docs
              .map((d) => d.data() as LibraryReadRecord)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'library_reads')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'library_reservations'),
        (snap) =>
          setLibraryReservations(
            snap.docs
              .map((d) => d.data() as LibraryReservation)
              .sort((a, b) => getMillis(b.updatedAt || b.createdAt) - getMillis(a.updatedAt || a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'library_reservations')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'reward_items'),
        (snap) =>
          setRewardItems(
            snap.docs
              .map((d) => d.data() as RewardItem)
              .sort((a, b) => a.costCoins - b.costCoins || a.title.localeCompare(b.title))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'reward_items')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'class_stories'),
        (snap) =>
          setClassStories(
            snap.docs
              .map((d) => d.data() as ClassStory)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'class_stories')
      )
    );

    return () => unsubs.forEach((u) => u());
  }, []);

  useEffect(() => {
    if (classes.length > 0 && (!selectedClassId || !classes.some((c) => c.id === selectedClassId))) {
      setSelectedClassId(classes[0].id);
    }
    if (classes.length > 0 && (!attClassId || !classes.some((c) => c.id === attClassId))) {
      setAttClassId(classes[0].id);
    }
  }, [classes, selectedClassId, attClassId]);

  // Keep student_rankings synced in Firestore whenever roster or grades change
  useEffect(() => {
    if (roster.length === 0) return;
    const activeRoster = roster.filter((s) => s.status === 'approved' && s.classId);
    const sig = `${activeRoster.length}|${grades.length}|${grades.reduce((acc, g) => acc + g.score, 0)}|${activeRoster
      .map((s) => `${s.uid}:${s.classId}:${s.firstName}:${s.lastName}`)
      .join(',')}`;
    if (sig === lastRankingsSignatureRef.current) return;

    if (rankingsSyncTimerRef.current) {
      window.clearTimeout(rankingsSyncTimerRef.current);
    }
    rankingsSyncTimerRef.current = window.setTimeout(async () => {
      lastRankingsSignatureRef.current = sig;
      try {
        await syncAllStudentRankingsByAdmin(roster, grades, rankings);
      } catch {
        // Error surfaced via handleFirestoreError
      }
    }, 900);

    return () => {
      if (rankingsSyncTimerRef.current) {
        window.clearTimeout(rankingsSyncTimerRef.current);
      }
    };
  }, [roster, grades, rankings]);

  // Silently keep public_stats/summary synced for the homepage statistics band
  useEffect(() => {
    if (classes.length === 0 && roster.length === 0 && teachers.length === 0) return;
    const studentsCount = roster.filter((s) => s.status === 'approved').length;
    const teachersCount = teachers.filter((t) => t.isActive).length;
    const classesCount = classes.filter((c) => c.isActive).length;
    const sig = `${studentsCount}|${teachersCount}|${classesCount}`;
    if (sig === lastPublicStatsSigRef.current) return;

    if (publicStatsSyncTimerRef.current) {
      window.clearTimeout(publicStatsSyncTimerRef.current);
    }
    publicStatsSyncTimerRef.current = window.setTimeout(async () => {
      lastPublicStatsSigRef.current = sig;
      try {
        await syncPublicSchoolStatsIfChanged({
          studentsCount,
          teachersCount,
          classesCount,
        });
      } catch {
        // Non-blocking background sync
      }
    }, 1200);

    return () => {
      if (publicStatsSyncTimerRef.current) {
        window.clearTimeout(publicStatsSyncTimerRef.current);
      }
    };
  }, [roster, teachers, classes]);

  // Pre-populate Admin daily attendance draft for chosen class and date (unmarked starts as null)
  useEffect(() => {
    if (!attClassId) return;
    const classStudents = roster.filter((s) => s.status === 'approved' && s.classId === attClassId);
    const nextDraft: Record<string, { status: AttendanceStatus | null; note: string }> = {};
    for (const s of classStudents) {
      const dailyId = `${attDate}_${s.uid}`;
      const existing = attendanceRecords.find((r) => r.id === dailyId);
      nextDraft[s.uid] = {
        status: existing ? existing.status : null,
        note: existing?.note || '',
      };
    }
    setAttDraft(nextDraft);
    setAttWarningMsg(null);
  }, [attClassId, attDate, roster, attendanceRecords]);

  const notifyBanner = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 6000);
  };

  const pendingStudents = useMemo(
    () => users.filter((u) => u.role === 'student' && u.status === 'pending'),
    [users]
  );

  const pendingParents = useMemo(
    () => users.filter((u) => u.role === 'parent' && u.status === 'pending'),
    [users]
  );

  const allParents = useMemo(() => users.filter((u) => u.role === 'parent'), [users]);

  const newTrustMessagesCount = useMemo(
    () => trustBoxMessages.filter((m) => m.status === 'new').length,
    [trustBoxMessages]
  );

  const pendingRewardsCount = useMemo(
    () => rewardRedemptions.filter((r) => r.status === 'pending').length,
    [rewardRedemptions]
  );

  const pendingExcusesCount = useMemo(
    () => parentExcuses.filter((e) => e.status === 'pending').length,
    [parentExcuses]
  );

  const pendingResetRequests = useMemo(
    () => passwordResetRequests.filter((r) => r.status === 'pending'),
    [passwordResetRequests]
  );

  const inspectors = useMemo(
    () => users.filter((u) => u.role === 'inspector'),
    [users]
  );

  const activeInspectors = useMemo(
    () => inspectors.filter((i) => i.status === 'approved'),
    [inspectors]
  );

  const approvedStudents = useMemo(
    () => roster.filter((s) => s.status === 'approved'),
    [roster]
  );

  const pendingCases = useMemo(
    () => inspectorCases.filter((c) => c.status === 'pending_review'),
    [inspectorCases]
  );

  const unreadNotifs = useMemo(() => notifications.filter((n) => !n.isRead).length, [notifications]);
  const pendingAppealsCount = useMemo(
    () => appeals.filter((a) => a.status === 'pending').length,
    [appeals]
  );
  const zeroStreakAlertsCount = useMemo(
    () => notifications.filter((n) => n.type === 'zero_streak_alert').length,
    [notifications]
  );
  const studentsWithZeroStreakCount = useMemo(
    () => roster.filter((s) => (s.consecutiveZeros || 0) > 0).length,
    [roster]
  );

  const activeClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) || null,
    [classes, selectedClassId]
  );

  const activeClassSchedules = useMemo(
    () => schedules.filter((s) => s.classId === selectedClassId),
    [schedules, selectedClassId]
  );

  const activeClassStudents = useMemo(
    () => approvedStudents.filter((s) => s.classId === selectedClassId),
    [approvedStudents, selectedClassId]
  );

  const userUidsSet = useMemo(() => new Set(users.map((u) => u.uid)), [users]);

  const duplicateRosterNames = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of activeClassStudents) {
      const key = `${s.lastName.trim().toLowerCase()}|${s.firstName.trim().toLowerCase()}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return counts;
  }, [activeClassStudents]);

  const filteredActiveClassStudents = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    if (!q) return activeClassStudents;
    return activeClassStudents.filter(
      (s) =>
        `${s.lastName} ${s.firstName}`.toLowerCase().includes(q) ||
        String(s.orderNumber || '').includes(q) ||
        (s.notes || '').toLowerCase().includes(q)
    );
  }, [activeClassStudents, rosterSearch]);

  const filteredNotifications = useMemo(() => {
    const q = notifSearch.trim().toLowerCase();
    return notifications.filter((n) => {
      if (notifFilter === 'unread' && n.isRead) return false;
      if (
        notifFilter === 'alerts' &&
        !['red_flag_alert', 'zero_streak_alert', 'inspector_case_forwarded'].includes(n.type)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.message.toLowerCase().includes(q) ||
        (n.studentName || '').toLowerCase().includes(q) ||
        (n.className || '').toLowerCase().includes(q)
      );
    });
  }, [notifications, notifFilter, notifSearch]);

  const filteredClasses = useMemo(() => {
    const q = classSearch.trim().toLowerCase();
    if (!q) return classes;
    return classes.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.homeroomTeacherName || '').toLowerCase().includes(q) ||
        (c.room || '').toLowerCase().includes(q)
    );
  }, [classes, classSearch]);

  const filteredTeachers = useMemo(() => {
    const q = teacherSearch.trim().toLowerCase();
    return teachers.filter((t) => {
      if (teacherStatusFilter === 'active' && !t.isActive) return false;
      if (teacherStatusFilter === 'inactive' && t.isActive) return false;
      if (!q) return true;
      return (
        `${t.firstName} ${t.lastName}`.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        (t.telegram || '').toLowerCase().includes(q)
      );
    });
  }, [teachers, teacherSearch, teacherStatusFilter]);

  const filteredLibraryBooks = useMemo(() => {
    const q = libSearch.trim().toLowerCase();
    return libraryBooks.filter((b) => {
      if (libCategoryFilter !== 'all' && b.category !== libCategoryFilter) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.subject.toLowerCase().includes(q) ||
        b.gradeLabel.toLowerCase().includes(q) ||
        (b.fileName || '').toLowerCase().includes(q)
      );
    });
  }, [libraryBooks, libCategoryFilter, libSearch]);

  const libraryReadCountByBook = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of libraryReads) {
      map.set(r.bookId, (map.get(r.bookId) || 0) + 1);
    }
    return map;
  }, [libraryReads]);

  const navItems: NavItem[] = [
    {
      id: 'overview',
      label: 'Boshqaruv va bildirishnomalar',
      icon: LayoutDashboard,
      badgeCount: unreadNotifs + pendingCases.length,
    },
    { id: 'classes', label: 'Sinflar boshqaruvi', icon: GraduationCap },
    {
      id: 'users',
      label: 'Foydalanuvchilar',
      icon: Users,
      badgeCount: pendingStudents.length + pendingParents.length + pendingResetRequests.length,
    },
    { id: 'teachers', label: 'O‘qituvchilar', icon: BookOpen },
    { id: 'events', label: 'Tadbirlar', icon: Sparkles },
    { id: 'attendance', label: 'Davomat', icon: CalendarCheck, badgeCount: pendingExcusesCount },
    { id: 'news', label: 'Maktab yangiliklari', icon: Newspaper },
    { id: 'stories', label: 'Sinf hayoti', icon: Camera },
    { id: 'library', label: 'E-Kutubxona', icon: Library },
    {
      id: 'store',
      label: 'IDUM Coin Do‘koni',
      icon: Store,
      badgeCount: pendingRewardsCount > 0 ? pendingRewardsCount : undefined,
    },
    {
      id: 'monitoring',
      label: 'Nazorat va tarix',
      icon: History,
      badgeCount: pendingAppealsCount + newTrustMessagesCount + pendingRewardsCount,
    },
    { id: 'settings', label: 'Sozlamalar', icon: Settings },
    { id: 'profile', label: 'Profilim', icon: UserIcon },
  ];

  // Handlers: Case Verification & Forwarding to Inspector
  const openReviewCaseModal = (c: InspectorCase, mode: 'forward' | 'dismiss') => {
    setReviewingCase(c);
    setCaseDecisionMode(mode);
    setSelectedInspectorUid(activeInspectors[0]?.uid || '');
    setOfficialNote(
      mode === 'forward'
        ? `O‘quvchida ${c.redFlagCount} ta qizil belgi qayd etildi. Maktab mas’uli tomonidan o‘rganilib, profilaktika inspektorining nazoratiga yuborildi.`
        : 'Holat maktab psixologi va sinf rahbari ishtirokida o‘rganilib, ichki tartibda hal qilindi.'
    );
  };

  const handleReviewCaseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewingCase || officialNote.trim().length < 5) return;
    setSubmitting(true);
    try {
      if (caseDecisionMode === 'forward') {
        const inspector = activeInspectors.find((i) => i.uid === selectedInspectorUid);
        if (!inspector) {
          notifyBanner('error', 'Iltimos, avval faol Profilaktika inspektorini tanlang.');
          setSubmitting(false);
          return;
        }
        await forwardCaseToInspectorByAdmin({
          admin: profile,
          inspectorCase: reviewingCase,
          inspector,
          officialNote: officialNote.trim(),
        });
        notifyBanner(
          'success',
          `${reviewingCase.studentName} bo‘yicha tasdiqlangan holat ${inspector.firstName} ${inspector.lastName} (inspektor) kabinetiga yuborildi.`
        );
      } else {
        await dismissInspectorCaseByAdmin({
          admin: profile,
          inspectorCase: reviewingCase,
          officialNote: officialNote.trim(),
        });
        notifyBanner('success', `${reviewingCase.studentName} bo‘yicha holat maktab ichida yopildi.`);
      }
      setReviewingCase(null);
      setOfficialNote('');
    } catch (err) {
      notifyBanner('error', err instanceof Error ? err.message : 'Holatni tasdiqlashda xatolik.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handlers: Class Modal
  const openCreateClassModal = () => {
    setEditingClass(null);
    setClsName('');
    setClsGradeLevel(9);
    setClsYear(settingYear || '2026-2027');
    setClsRoom('');
    setClsHomeroomId('');
    setClsTeacherIds([]);
    setClassModalOpen(true);
  };

  const openEditClassModal = (cls: SchoolClass) => {
    setEditingClass(cls);
    setClsName(cls.name);
    setClsGradeLevel(cls.gradeLevel);
    setClsYear(cls.academicYear);
    setClsRoom(cls.room || '');
    setClsHomeroomId(cls.homeroomTeacherId || '');
    setClsTeacherIds(cls.teacherIds || []);
    setClassModalOpen(true);
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clsName.trim()) return;
    setSubmitting(true);
    try {
      const homeroomTeacher = teachers.find((t) => t.uid === clsHomeroomId);
      const savedId = await saveClassByAdmin({
        admin: profile,
        existingClass: editingClass,
        name: clsName,
        gradeLevel: clsGradeLevel,
        academicYear: clsYear,
        room: clsRoom,
        homeroomTeacherId: clsHomeroomId,
        homeroomTeacherName: homeroomTeacher
          ? `${homeroomTeacher.firstName} ${homeroomTeacher.lastName}`
          : '',
        teacherIds: clsTeacherIds,
        allTeachers: teachers,
        classStudents: editingClass
          ? roster.filter((s) => s.classId === editingClass.id)
          : [],
        existingUserUids: userUidsSet,
      });
      setSelectedClassId(savedId);
      setClassModalOpen(false);
      notifyBanner('success', `${clsName} sinfi muvaffaqiyatli saqlandi.`);
    } catch (err) {
      notifyBanner('error', err instanceof Error ? err.message : 'Sinfni saqlashda xatolik.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClass = async (cls: SchoolClass) => {
    setSubmitting(true);
    try {
      await deleteClassByAdmin({
        admin: profile,
        schoolClass: cls,
        classSchedules: schedules.filter((s) => s.classId === cls.id),
        allTeachers: teachers,
      });
      notifyBanner('success', `${cls.name} sinfi o‘chirildi.`);
    } finally {
      setSubmitting(false);
    }
  };

  // Handlers: Schedule Modal (inside Sinflar boshqaruvi)
  const openCreateScheduleModal = (presetDay?: number, presetOrder?: number) => {
    const day = presetDay || selectedDay;
    const order = presetOrder || 1;
    setEditingSchedule(null);
    setSchDay(day);
    setSchOrder(order);
    setSchStart(DEFAULT_LESSON_TIMES[order]?.start || '08:30');
    setSchEnd(DEFAULT_LESSON_TIMES[order]?.end || '09:15');
    setSchSubject('');
    setSchTeacherId(teachers[0]?.uid || '');
    setSchRoom(activeClass?.room || '');
    setSchHomework('');
    setScheduleModalOpen(true);
  };

  const openEditScheduleModal = (entry: ScheduleEntry) => {
    setEditingSchedule(entry);
    setSchDay(entry.dayOfWeek);
    setSchOrder(entry.lessonOrder);
    setSchStart(entry.startTime);
    setSchEnd(entry.endTime);
    setSchSubject(entry.subject);
    setSchTeacherId(entry.teacherId || '');
    setSchRoom(entry.room);
    setSchHomework(entry.homework || '');
    setScheduleModalOpen(true);
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClass || !schSubject.trim() || !schRoom.trim()) return;
    setSubmitting(true);
    try {
      const teacher = teachers.find((t) => t.uid === schTeacherId);
      await saveScheduleEntryByAdmin({
        admin: profile,
        existingId: editingSchedule?.id,
        classId: activeClass.id,
        className: activeClass.name,
        dayOfWeek: schDay,
        lessonOrder: schOrder,
        startTime: schStart,
        endTime: schEnd,
        subject: schSubject,
        teacherId: teacher?.uid || '',
        teacherName: teacher ? `${teacher.firstName} ${teacher.lastName}` : 'Belgilanmagan',
        room: schRoom,
        homework: schHomework,
      });
      setScheduleModalOpen(false);
      setSelectedDay(schDay);
      notifyBanner('success', `${activeClass.name} sinfi dars jadvali yangilandi.`);
    } catch (err) {
      notifyBanner('error', err instanceof Error ? err.message : 'Jadvalni saqlashda xatolik.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handlers: Teacher Modal
  const openCreateTeacherModal = () => {
    setEditingTeacher(null);
    setTeacherCreateMethod('credentials');
    setTFirstName('');
    setTLastName('');
    setTSubject('');
    setTTelegram('');
    setTLogin('');
    setTPassword('');
    setTGoogleEmail('');
    setTIsActive(true);
    setTeacherModalOpen(true);
  };

  const openEditTeacherModal = (t: TeacherPublic) => {
    setEditingTeacher(t);
    setTFirstName(t.firstName);
    setTLastName(t.lastName);
    setTSubject(t.subject);
    setTTelegram(t.telegram || '');
    setTIsActive(t.isActive);
    setTeacherModalOpen(true);
  };

  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingTeacher) {
        await updateTeacherByAdmin({
          admin: profile,
          teacherUid: editingTeacher.uid,
          firstName: tFirstName,
          lastName: tLastName,
          subject: tSubject,
          telegram: tTelegram,
          isActive: tIsActive,
        });
        notifyBanner('success', `${tFirstName} ${tLastName} ma’lumotlari yangilandi.`);
      } else if (teacherCreateMethod === 'credentials') {
        await createTeacherWithPasswordByAdmin({
          admin: profile,
          firstName: tFirstName,
          lastName: tLastName,
          subject: tSubject,
          telegram: tTelegram,
          login: tLogin,
          password: tPassword,
        });
        notifyBanner('success', `${tFirstName} ${tLastName} o‘qituvchi hisobi yaratildi.`);
      } else {
        await createTeacherGoogleInviteByAdmin({
          admin: profile,
          firstName: tFirstName,
          lastName: tLastName,
          subject: tSubject,
          telegram: tTelegram,
          googleEmail: tGoogleEmail,
          role: 'teacher',
        });
        notifyBanner(
          'success',
          `${tGoogleEmail} uchun o‘qituvchi taklifi yaratildi. Google bilan kirganda avtomatik faollashadi.`
        );
      }
      setTeacherModalOpen(false);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        notifyBanner(
          'error',
          "Firebase Console'da Email/Password sign-in yoqilmagan. 'Google Email taklifi' usulidan foydalaning."
        );
      } else {
        notifyBanner('error', err instanceof Error ? err.message : "O‘qituvchini saqlashda xatolik.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Handlers: Inspector Modal
  const openCreateInspectorModal = () => {
    setEditingInspector(null);
    setInspectorCreateMethod('credentials');
    setInsFirstName('');
    setInsLastName('');
    setInsTelegram('');
    setInsLogin('');
    setInsPassword('');
    setInsGoogleEmail('');
    setInsIsActive(true);
    setInspectorModalOpen(true);
  };

  const openEditInspectorModal = (ins: UserAccount) => {
    setEditingInspector(ins);
    setInsFirstName(ins.firstName);
    setInsLastName(ins.lastName);
    setInsTelegram(ins.telegram || '');
    setInsIsActive(ins.status === 'approved');
    setInspectorModalOpen(true);
  };

  const handleSaveInspector = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingInspector) {
        await updateInspectorByAdmin({
          admin: profile,
          inspectorUid: editingInspector.uid,
          firstName: insFirstName,
          lastName: insLastName,
          telegram: insTelegram,
          isActive: insIsActive,
        });
        notifyBanner('success', `${insFirstName} ${insLastName} (inspektor) yangilandi.`);
      } else if (inspectorCreateMethod === 'credentials') {
        await createInspectorWithPasswordByAdmin({
          admin: profile,
          firstName: insFirstName,
          lastName: insLastName,
          telegram: insTelegram,
          login: insLogin,
          password: insPassword,
        });
        notifyBanner('success', `${insFirstName} ${insLastName} Profilaktika inspektori yaratildi.`);
      } else {
        await createTeacherGoogleInviteByAdmin({
          admin: profile,
          firstName: insFirstName,
          lastName: insLastName,
          subject: 'Profilaktika inspektori',
          telegram: insTelegram,
          googleEmail: insGoogleEmail,
          role: 'inspector',
        });
        notifyBanner('success', `${insGoogleEmail} uchun Inspektor Google taklifi yaratildi.`);
      }
      setInspectorModalOpen(false);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        notifyBanner(
          'error',
          "Firebase Console'da Email/Password yoqilmagan. 'Google Email taklifi' orqali yarating."
        );
      } else {
        notifyBanner('error', err instanceof Error ? err.message : 'Inspektorni saqlashda xatolik.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const getUnregisteredEntriesForClass = (classId?: string) => {
    if (!classId) return [];
    return approvedStudents.filter(
      (s) => s.classId === classId && !userUidsSet.has(s.uid) && s.accountStatus !== 'linked'
    );
  };

  const findClassForStudent = (student: UserAccount): SchoolClass | null => {
    const byId = classes.find((c) => c.id === student.classId);
    if (byId) return byId;
    if (student.className) {
      const normalized = student.className.trim().toLowerCase();
      return classes.find((c) => c.name.trim().toLowerCase() === normalized) || null;
    }
    return null;
  };

  const handleApproveStudent = async (student: UserAccount) => {
    const matchedCls = findClassForStudent(student);
    const unlinkedEntries = getUnregisteredEntriesForClass(matchedCls?.id || student.classId);
    if (unlinkedEntries.length > 0) {
      const exactMatches = unlinkedEntries.filter(
        (entry) =>
          entry.firstName.trim().toLowerCase() === student.firstName.trim().toLowerCase() &&
          entry.lastName.trim().toLowerCase() === student.lastName.trim().toLowerCase()
      );
      setApprovingPendingStudent(student);
      setSelectedLinkRosterUid(exactMatches.length === 1 ? exactMatches[0].uid : '');
      return;
    }

    setSubmitting(true);
    try {
      await approveOrRejectStudent({
        admin: profile,
        student,
        decision: 'approved',
        classObj: matchedCls,
      });
      notifyBanner('success', `${student.firstName} ${student.lastName} tasdiqlandi.`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmApproveWithLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvingPendingStudent) return;
    setSubmitting(true);
    try {
      const cls = findClassForStudent(approvingPendingStudent);
      const linkEntry = selectedLinkRosterUid
        ? roster.find((r) => r.uid === selectedLinkRosterUid) || null
        : null;
      await approveOrRejectStudent({
        admin: profile,
        student: approvingPendingStudent,
        decision: 'approved',
        classObj: cls,
        linkToRosterEntry: linkEntry,
      });
      notifyBanner(
        'success',
        linkEntry
          ? `${approvingPendingStudent.firstName} ${approvingPendingStudent.lastName} tasdiqlandi va #${linkEntry.orderNumber || '-'} yozuvga bog‘landi.`
          : `${approvingPendingStudent.firstName} ${approvingPendingStudent.lastName} tasdiqlandi.`
      );
      setApprovingPendingStudent(null);
      setSelectedLinkRosterUid('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolveResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingResetReq) return;
    setSubmitting(true);
    try {
      const res = await resolvePasswordResetRequestByAdmin({
        admin: profile,
        request: resolvingResetReq,
        status: resetDecisionStatus,
        resolutionNote: resetResolutionNote.trim(),
        sendEmailReset: resetDecisionStatus === 'resolved',
      });
      setResolvingResetReq(null);
      setResetResolutionNote('');
      notifyBanner(
        'success',
        resetDecisionStatus === 'resolved'
          ? res.emailResetSent
            ? 'Parol tiklash so‘rovi hal qilindi va email orqali tiklash havolasi yuborildi.'
            : 'Parol tiklash so‘rovi hal qilingan deb belgilandi.'
          : 'Parol tiklash so‘rovi rad etildi.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingStudent) return;
    setSubmitting(true);
    try {
      await approveOrRejectStudent({
        admin: profile,
        student: rejectingStudent,
        decision: 'rejected',
        rejectionReason: rejectionReason.trim() || "Ma'lumotlar tasdiqlanmadi",
      });
      setRejectingStudent(null);
      setRejectionReason('');
      notifyBanner('success', "O‘quvchi arizasi rad etildi.");
    } finally {
      setSubmitting(false);
    }
  };

  const openApproveParentModal = (parentUser: UserAccount) => {
    setApprovingParent(parentUser);
    const classStudents = approvedStudents.filter((s) =>
      parentUser.childClassId ? s.classId === parentUser.childClassId : true
    );
    const hint = (parentUser.childStudentName || '').trim().toLowerCase();
    const matched = hint
      ? classStudents.find((s) => {
          const fullA = `${s.firstName} ${s.lastName}`.toLowerCase();
          const fullB = `${s.lastName} ${s.firstName}`.toLowerCase();
          return fullA.includes(hint) || fullB.includes(hint) || hint.includes(s.firstName.toLowerCase());
        })
      : undefined;
    setSelectedChildStudentUid(
      matched?.uid || parentUser.childStudentId || classStudents[0]?.uid || ''
    );
  };

  const handleConfirmApproveParent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvingParent) return;
    const child = approvedStudents.find((s) => s.uid === selectedChildStudentUid);
    if (!child) {
      notifyBanner('error', 'Iltimos, ota-onaga farzand (o‘quvchi)ni tanlang.');
      return;
    }
    setSubmitting(true);
    try {
      await approveOrRejectParentByAdmin({
        admin: profile,
        parentUser: approvingParent,
        decision: 'approved',
        linkedStudent: child,
      });
      notifyBanner(
        'success',
        `${approvingParent.firstName} ${approvingParent.lastName} tasdiqlandi va ${child.firstName} ${child.lastName} (${child.className}) bilan bog‘landi.`
      );
      setApprovingParent(null);
      setSelectedChildStudentUid('');
    } catch (err) {
      notifyBanner('error', formatFirestoreErrorUz(err, 'Ota-onani tasdiqlashda xatolik.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectParentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingParent) return;
    setSubmitting(true);
    try {
      await approveOrRejectParentByAdmin({
        admin: profile,
        parentUser: rejectingParent,
        decision: 'rejected',
        rejectionReason: parentRejectReason.trim() || 'Ota-ona arizasi tasdiqlanmadi.',
      });
      notifyBanner('success', 'Ota-ona arizasi rad etildi.');
      setRejectingParent(null);
      setParentRejectReason('');
    } catch (err) {
      notifyBanner('error', formatFirestoreErrorUz(err, 'Rad etishda xatolik.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportAdminGrades = (format: 'csv' | 'pdf') => {
    const filtered = grades
      .filter((g) =>
        `${g.studentName} ${g.className} ${g.subject} ${g.teacherName}`
          .toLowerCase()
          .includes(monitoringSearch.toLowerCase())
      )
      .sort((a, b) => (gradeSortAsc ? a.score - b.score : b.score - a.score));
    if (filtered.length === 0) return;

    const headers = ['Sana', 'Dars', 'O‘quvchi', 'Sinf', 'Fan', 'O‘qituvchi', 'Baho', 'Izoh'];
    const rows = filtered.map((g) => [
      g.date,
      `${g.lessonOrder}-dars`,
      g.studentName,
      g.className,
      g.subject,
      g.teacherName,
      g.score,
      g.comment || '—',
    ]);
    if (format === 'csv') {
      exportToExcelCsv(
        `131-idum-maktab-baholari-${new Date().toISOString().slice(0, 10)}`,
        headers,
        rows
      );
    } else {
      const avg = (filtered.reduce((acc, g) => acc + g.score, 0) / filtered.length).toFixed(2);
      exportToPrintablePdf({
        title: 'Maktab baholar jurnali (Umumiy hisobot)',
        subtitle: settingSchoolName,
        metaRows: [
          { label: 'O‘quv yili', value: settingYear },
          { label: 'Yozuvlar soni', value: `${filtered.length} ta` },
          { label: 'O‘rtacha ball', value: avg },
        ],
        headers,
        rows,
      });
    }
  };

  const handleExportAdminAttendance = (format: 'csv' | 'pdf') => {
    if (!attActiveClass || attClassStudents.length === 0) return;
    const statusLabel = (st: AttendanceStatus | null | undefined) => {
      if (st === 'present') return 'Keldi';
      if (st === 'absent') return 'Kelmadi';
      if (st === 'excused') return 'Sababli';
      return 'Belgilanmagan';
    };
    const headers = ['№', 'O‘quvchi', 'Sinf', 'Sana', 'Holat', 'Izoh'];
    const rows = attClassStudents.map((s, idx) => [
      s.orderNumber ?? idx + 1,
      `${s.lastName} ${s.firstName}`,
      attActiveClass.name,
      attDate,
      statusLabel(attDraft[s.uid]?.status),
      attDraft[s.uid]?.note || '—',
    ]);
    if (format === 'csv') {
      exportToExcelCsv(`131-idum-davomat-${attActiveClass.name}-${attDate}`, headers, rows);
    } else {
      exportToPrintablePdf({
        title: `Kunlik davomat hisoboti — ${attActiveClass.name}`,
        subtitle: settingSchoolName,
        metaRows: [
          { label: 'Sinf', value: attActiveClass.name },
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

  const handleReplyTrustBoxAdmin = async (msg: TrustBoxMessage) => {
    const replyText = (trustReplyDraft[msg.id] || '').trim();
    if (!replyText) return;
    const st = trustStatusDraft[msg.id] || (msg.status === 'new' ? 'in_review' : msg.status);
    setTrustBusyId(msg.id);
    try {
      await replyTrustBoxMessage({
        staff: profile,
        messageItem: msg,
        status: st === 'new' ? 'in_review' : st,
        replyText,
      });
      setTrustReplyDraft((prev) => ({ ...prev, [msg.id]: '' }));
      notifyBanner('success', 'Ishonch qutisi murojaatiga javob saqlandi.');
    } catch (err) {
      notifyBanner('error', formatFirestoreErrorUz(err, 'Javob yuborishda xatolik.'));
    } finally {
      setTrustBusyId(null);
    }
  };

  const handleUpdateRewardStatus = async (
    redemption: RewardRedemption,
    status: Exclude<RewardRedemptionStatus, 'pending'>
  ) => {
    setRewardBusyId(redemption.id);
    try {
      await updateRewardRedemptionStatus({
        admin: profile,
        redemption,
        status,
      });
      notifyBanner(
        'success',
        status === 'fulfilled'
          ? `${redemption.studentName} uchun sovg‘a topshirilgan deb belgilandi.`
          : `${redemption.studentName} buyurtmasi bekor qilindi va coin balansga qaytarildi.`
      );
    } catch (err) {
      notifyBanner('error', formatFirestoreErrorUz(err, 'Buyurtma holatini yangilashda xatolik.'));
    } finally {
      setRewardBusyId(null);
    }
  };

  const handleAdminResolveExcuse = async (
    req: ParentExcuseRequest,
    decision: 'approved' | 'rejected'
  ) => {
    setExcuseBusyId(req.id);
    try {
      await resolveParentExcuseRequest({
        reviewer: profile,
        request: req,
        decision,
        markAttendanceExcused: decision === 'approved',
      });
      notifyBanner(
        'success',
        decision === 'approved'
          ? `${req.studentName} ma’lumotnomasi tasdiqlandi va davomat «Sababli» qilindi.`
          : `${req.studentName} ma’lumotnomasi rad etildi.`
      );
    } catch (err) {
      notifyBanner('error', formatFirestoreErrorUz(err, 'Ma’lumotnomani yangilashda xatolik.'));
    } finally {
      setExcuseBusyId(null);
    }
  };

  const handleAssignStudentToSelectedClass = async () => {
    if (!activeClass || !assignStudentId) return;
    const targetStudent = approvedStudents.find((s) => s.uid === assignStudentId);
    if (!targetStudent) return;
    setSubmitting(true);
    try {
      await assignStudentToClassByAdmin({
        admin: profile,
        student: targetStudent,
        targetClass: activeClass,
      });
      setAssignStudentId('');
      notifyBanner(
        'success',
        `${targetStudent.firstName} ${targetStudent.lastName} ${activeClass.name} sinfiga biriktirildi.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Handlers: Roster Student Add / Edit / Delete inside Sinflar boshqaruvi
  const openAddRosterStudentModal = () => {
    if (!activeClass) return;
    const maxOrder = activeClassStudents.reduce((acc, s) => Math.max(acc, s.orderNumber || 0), 0);
    setEditingRosterStudent(null);
    setRLastName('');
    setRFirstName('');
    setROrderNumber(String(maxOrder + 1));
    setRClassId(activeClass.id);
    setRNotes('');
    setRosterModalOpen(true);
  };

  const openEditRosterStudentModal = (student: StudentRoster) => {
    setEditingRosterStudent(student);
    setRLastName(student.lastName);
    setRFirstName(student.firstName);
    setROrderNumber(student.orderNumber ? String(student.orderNumber) : '');
    setRClassId(student.classId);
    setRNotes(student.notes || '');
    setRosterModalOpen(true);
  };

  const handleSaveRosterStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rLastName.trim() || !rFirstName.trim()) return;
    const targetCls = classes.find((c) => c.id === rClassId) || activeClass;
    if (!targetCls) return;
    const parsedOrder = rOrderNumber.trim() ? Number(rOrderNumber.trim()) : undefined;
    setSubmitting(true);
    try {
      if (editingRosterStudent) {
        await updateRosterStudentByAdmin({
          admin: profile,
          student: editingRosterStudent,
          firstName: rFirstName,
          lastName: rLastName,
          targetClass: targetCls,
          orderNumber: parsedOrder,
          notes: rNotes,
        });
        notifyBanner('success', `${rLastName.trim()} ${rFirstName.trim()} ma’lumotlari yangilandi.`);
      } else {
        await addRosterStudentByAdmin({
          admin: profile,
          schoolClass: targetCls,
          firstName: rFirstName,
          lastName: rLastName,
          orderNumber: parsedOrder,
          notes: rNotes,
        });
        notifyBanner('success', `${rLastName.trim()} ${rFirstName.trim()} ${targetCls.name} sinfiga qo‘shildi.`);
      }
      setRosterModalOpen(false);
      setEditingRosterStudent(null);
    } catch (err) {
      notifyBanner('error', err instanceof Error ? err.message : 'O‘quvchini saqlashda xatolik.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDeleteRosterStudent = async () => {
    if (!deletingRosterStudent) return;
    setSubmitting(true);
    try {
      await deleteRosterStudentByAdmin(profile, deletingRosterStudent);
      notifyBanner(
        'success',
        `${deletingRosterStudent.lastName} ${deletingRosterStudent.firstName} ro‘yxatdan o‘chirildi.`
      );
      setDeletingRosterStudent(null);
    } catch (err) {
      notifyBanner('error', err instanceof Error ? err.message : 'O‘quvchini o‘chirishda xatolik.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await saveSchoolSettingsByAdmin({
        admin: profile,
        schoolName: settingSchoolName,
        academicYear: settingYear,
        redFlagThreshold: settingRedFlags,
        zeroStreakThreshold: settingZeroStreak,
      });
      notifyBanner('success', 'Maktab sozlamalari saqlandi.');
    } finally {
      setSubmitting(false);
    }
  };

  const openResetGradesModal = () => {
    setResetConfirmWord('');
    setResetConfirmChecked(false);
    setResetGradesModalOpen(true);
  };

  const handleDownloadGradesBackupOnly = async () => {
    setSubmitting(true);
    try {
      const { fileName, json, snapshot } = await createGradesBackupByAdmin(profile);
      triggerJsonDownload(fileName, json);
      notifyBanner(
        'success',
        `Zaxira nusxasi yuklab olindi (${fileName}): ${snapshot.summary.gradesCount} ta baho va ${snapshot.summary.zeroStreakAlertsCount} ta 0-ball ogohlantirishi.`
      );
    } catch (err) {
      notifyBanner(
        'error',
        err instanceof Error ? err.message : 'Zaxira nusxasini yaratishda xatolik.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmResetAllGrades = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetConfirmChecked || resetConfirmWord.trim().toUpperCase() !== 'TOZALASH') {
      return;
    }
    setSubmitting(true);
    try {
      const result = await resetAllGradesByAdmin(profile);
      setLastGradesResetResult(result);
      setResetGradesModalOpen(false);
      setResetConfirmWord('');
      setResetConfirmChecked(false);
      notifyBanner(
        'success',
        `Baholar tizimi qayta boshlandi! Zaxira (${result.backupFileName}) saqlandi. ${result.deletedGradesCount} ta baho va ${result.deletedZeroStreakAlertsCount} ta 0-ball ogohlantirishi tozalandi.`
      );
    } catch (err) {
      notifyBanner(
        'error',
        err instanceof Error ? err.message : 'Baholar tizimini tozalashda xatolik yuz berdi.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Handlers: Events CRUD & Participants
  const openCreateEventModal = () => {
    setEditingEvent(null);
    setEvTitle('');
    setEvDesc('');
    setEvImageUrl('');
    setEvDate(new Date().toISOString().slice(0, 10));
    setEvTime('14:00');
    setEvLocation('Maktab majlislar zali');
    setEvTotalCapacity(60);
    setEvPerClassLimit(5);
    setEvIsPublished(true);
    setEventModalOpen(true);
  };

  const openEditEventModal = (ev: SchoolEvent) => {
    setEditingEvent(ev);
    setEvTitle(ev.title);
    setEvDesc(ev.description);
    setEvImageUrl(ev.imageUrl || '');
    setEvDate(ev.date);
    setEvTime(ev.time);
    setEvLocation(ev.location);
    setEvTotalCapacity(ev.totalCapacity);
    setEvPerClassLimit(ev.perClassLimit);
    setEvIsPublished(ev.isPublished);
    setEventModalOpen(true);
  };

  const handleEventImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setEvImageUploading(true);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setEvImageUrl(compressed);
    } catch (err) {
      notifyBanner('error', err instanceof Error ? err.message : 'Rasmni yuklashda xatolik.');
    } finally {
      setEvImageUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim() || !evDesc.trim() || !evLocation.trim()) return;
    setSubmitting(true);
    try {
      await saveSchoolEventByAdmin({
        admin: profile,
        existingEvent: editingEvent,
        title: evTitle,
        description: evDesc,
        imageUrl: evImageUrl,
        date: evDate,
        time: evTime,
        location: evLocation,
        totalCapacity: Number(evTotalCapacity),
        perClassLimit: Number(evPerClassLimit),
        isPublished: evIsPublished,
      });
      setEventModalOpen(false);
      notifyBanner('success', `«${evTitle.trim()}» tadbiri muvaffaqiyatli saqlandi.`);
    } catch (err) {
      notifyBanner('error', err instanceof Error ? err.message : 'Tadbirni saqlashda xatolik.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEvent = async (ev: SchoolEvent) => {
    setSubmitting(true);
    try {
      await deleteSchoolEventByAdmin(profile, ev);
      if (participantsEvent?.id === ev.id) setParticipantsEvent(null);
      notifyBanner('success', `«${ev.title}» tadbiri o‘chirildi.`);
    } catch (err) {
      notifyBanner('error', err instanceof Error ? err.message : 'Tadbirni o‘chirishda xatolik.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveParticipant = async (reg: EventRegistration) => {
    setSubmitting(true);
    try {
      await removeEventRegistrationByAdmin({ admin: profile, registration: reg });
      notifyBanner('success', `${reg.studentName} tadbir ro‘yxatidan chiqarildi.`);
    } catch (err) {
      notifyBanner('error', err instanceof Error ? err.message : 'Ishtirokchini o‘chirishda xatolik.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handlers: Admin Daily Attendance
  const attActiveClass = useMemo(
    () => classes.find((c) => c.id === attClassId) || null,
    [classes, attClassId]
  );

  const attClassStudents = useMemo(
    () => approvedStudents.filter((s) => s.classId === attClassId),
    [approvedStudents, attClassId]
  );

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

  const dailyAttendanceSummary = useMemo(() => {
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
    for (const r of attendanceRecords) {
      if (r.id !== `${r.date}_${r.studentId}`) continue;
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
    return Array.from(groups.values()).sort(
      (a, b) => b.date.localeCompare(a.date) || a.className.localeCompare(b.className)
    );
  }, [attendanceRecords]);

  const attendanceAuditLogs = useMemo(
    () => auditLogs.filter((l) => l.entityType === 'attendance'),
    [auditLogs]
  );

  const handleRequestAdminAttendance = () => {
    if (!attActiveClass || attClassStudents.length === 0) return;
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

  const handleConfirmSaveAdminAttendance = async () => {
    if (!attActiveClass || attClassStudents.length === 0 || unmarkedAttStudents.length > 0) return;
    setSubmitting(true);
    try {
      await saveDailyAttendanceRecords({
        actor: profile,
        schoolClass: attActiveClass,
        date: attDate,
        entries: attClassStudents.map((s) => ({
          student: s,
          status: attDraft[s.uid]?.status as AttendanceStatus,
          note: attDraft[s.uid]?.note || '',
        })),
      });
      setAttConfirmOpen(false);
      notifyBanner('success', 'Davomat muvaffaqiyatli saqlandi');
    } catch (err) {
      setAttConfirmOpen(false);
      notifyBanner('error', formatFirestoreErrorUz(err, 'Davomatni saqlashda xatolik.'));
    } finally {
      setSubmitting(false);
    }
  };

  // Handlers: School News CRUD
  const openCreateNewsModal = () => {
    setEditingNews(null);
    setNwTitle('');
    setNwCategory('Yangilik');
    setNwPublishedDate(new Date().toISOString().slice(0, 10));
    setNwImageUrl('');
    setNwSummary('');
    setNwContent('');
    setNwIsPublished(true);
    setNewsModalOpen(true);
  };

  const openEditNewsModal = (item: SchoolNews) => {
    setEditingNews(item);
    setNwTitle(item.title);
    setNwCategory(item.category || 'Yangilik');
    setNwPublishedDate(item.publishedDate);
    setNwImageUrl(item.imageUrl || '');
    setNwSummary(item.summary || '');
    setNwContent(item.content);
    setNwIsPublished(item.isPublished);
    setNewsModalOpen(true);
  };

  const handleNewsImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNwImageUploading(true);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setNwImageUrl(compressed);
    } catch (err) {
      notifyBanner('error', err instanceof Error ? err.message : 'Rasmni yuklashda xatolik.');
    } finally {
      setNwImageUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nwTitle.trim() || !nwContent.trim()) return;
    setSubmitting(true);
    try {
      await saveSchoolNewsByAdmin({
        admin: profile,
        existingNews: editingNews,
        title: nwTitle,
        summary: nwSummary,
        content: nwContent,
        imageUrl: nwImageUrl,
        category: nwCategory,
        publishedDate: nwPublishedDate,
        isPublished: nwIsPublished,
      });
      setNewsModalOpen(false);
      notifyBanner('success', `«${nwTitle.trim()}» yangiligi saqlandi.`);
    } catch (err) {
      notifyBanner('error', err instanceof Error ? err.message : 'Yangilikni saqlashda xatolik.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteNews = async (item: SchoolNews) => {
    setSubmitting(true);
    try {
      await deleteSchoolNewsByAdmin(profile, item);
      notifyBanner('success', `«${item.title}» yangiligi o‘chirildi.`);
    } catch (err) {
      notifyBanner('error', err instanceof Error ? err.message : 'Yangilikni o‘chirishda xatolik.');
    } finally {
      setSubmitting(false);
    }
  };

  // Load live Telegram posts when administrator opens the News tab
  const loadAdminTelegramFeed = async (force = false) => {
    setTgLoading(true);
    if (force) setTgStatusMsg(null);
    try {
      const feed = await fetchTelegramFeed({ limit: 12 });
      setTgPosts(feed.posts);
      if (force) {
        setTgStatusMsg({
          type: 'success',
          text: `${feed.posts.length} ta post ${TELEGRAM_CHANNEL_HANDLE} kanalidan yuklandi.`,
        });
      }
    } catch (err) {
      setTgStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Telegram kanalidan ma’lumot olishda xatolik.',
      });
    } finally {
      setTgLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'news' && tgPosts.length === 0 && !tgLoading) {
      void loadAdminTelegramFeed(false);
    }
  }, [activeTab]);

  const handleAdminSyncTelegramPosts = async () => {
    if (tgPosts.length === 0) {
      await loadAdminTelegramFeed(true);
      return;
    }
    setTgSyncBusy(true);
    setTgStatusMsg(null);
    try {
      const synced = await syncTelegramPostsToFirestoreByAdmin(profile, tgPosts);
      setTgStatusMsg({
        type: 'success',
        text: `${synced} ta Telegram posti Firestore keshiga va rasmlari Storagega saqlandi.`,
      });
      notifyBanner('success', `${synced} ta Telegram posti Firestore keshiga saqlandi.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Telegram postlarini sinxronlashda xatolik.';
      setTgStatusMsg({ type: 'error', text: message });
      notifyBanner('error', message);
    } finally {
      setTgSyncBusy(false);
    }
  };

  const handleAdminToggleTelegramAchievement = async (post: TelegramPostItem) => {
    const nextManual = !post.manualAchievement;
    setTgPinBusyId(post.id);
    setTgStatusMsg(null);
    try {
      await toggleTelegramPostAchievementByAdmin(profile, post, nextManual);
      setTgPosts((prev) =>
        prev.map((item) =>
          item.id === post.id ? { ...item, manualAchievement: nextManual } : item
        )
      );
      notifyBanner(
        'success',
        nextManual
          ? `#${post.id} posti bosh sahifadagi yutuqlar vitrinasiga belgilandi.`
          : `#${post.id} postidan yutuq belgisi olib tashlandi.`
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Yutuq belgisini saqlashda xatolik.';
      setTgStatusMsg({ type: 'error', text: message });
      notifyBanner('error', message);
    } finally {
      setTgPinBusyId(null);
    }
  };

  // Handlers: E-Kutubxona PDF Books CRUD
  const makeEmptyQuiz = (): LibraryQuizQuestion[] => [
    { question: '', options: ['', '', ''], correctIndex: 0 },
    { question: '', options: ['', '', ''], correctIndex: 0 },
    { question: '', options: ['', '', ''], correctIndex: 0 },
  ];

  const openCreateBookModal = () => {
    setEditingBook(null);
    setLbTitle('');
    setLbAuthor('');
    setLbCategory('textbook');
    setLbGradeLabel('10-sinf');
    setLbSubject('Matematika');
    setLbPagesCount(120);
    setLbTotalCopies(5);
    setLbQuizQuestions(makeEmptyQuiz());
    setLbDescription('');
    setLbChaptersText('');
    setLbSourceType('upload');
    setLbPdfUrl('');
    setLbFileName('');
    setLbFileSizeKb(0);
    setLbIsPublished(true);
    setLbModalError(null);
    setLibModalOpen(true);
  };

  const openEditBookModal = (book: LibraryBook) => {
    setEditingBook(book);
    setLbTitle(book.title);
    setLbAuthor(book.author);
    setLbCategory(book.category);
    setLbGradeLabel(book.gradeLabel);
    setLbSubject(book.subject);
    setLbPagesCount(book.pagesCount || 100);
    setLbTotalCopies(typeof book.totalCopies === 'number' ? book.totalCopies : 5);
    if (book.quizQuestions && book.quizQuestions.length > 0) {
      const padded = [0, 1, 2].map((i) => {
        const q = book.quizQuestions?.[i];
        return q
          ? {
              question: q.question || '',
              options: [0, 1, 2].map((oi) => q.options?.[oi] || ''),
              correctIndex: Math.max(0, Math.min(2, q.correctIndex || 0)),
            }
          : { question: '', options: ['', '', ''], correctIndex: 0 };
      });
      setLbQuizQuestions(padded);
    } else {
      setLbQuizQuestions(makeEmptyQuiz());
    }
    setLbDescription(book.description);
    setLbChaptersText((book.chaptersSummary || []).join('\n'));
    const inferredSource: 'upload' | 'url' =
      book.sourceType === 'upload' || (book.pdfUrl || '').startsWith('data:application/pdf')
        ? 'upload'
        : 'url';
    setLbSourceType(inferredSource);
    setLbPdfUrl(book.pdfUrl);
    setLbFileName(book.fileName || (inferredSource === 'upload' ? 'kitob.pdf' : ''));
    setLbFileSizeKb(book.fileSizeKb || 0);
    setLbIsPublished(book.isPublished !== false);
    setLbModalError(null);
    setLibModalOpen(true);
  };

  const handleLibraryPdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLbModalError(null);
    setLbPdfUploading(true);
    try {
      const parsed = await readPdfFileAsDataUrl(file);
      setLbSourceType('upload');
      setLbPdfUrl(parsed.dataUrl);
      setLbFileName(parsed.fileName);
      setLbFileSizeKb(parsed.fileSizeKb);
    } catch (err) {
      setLbModalError(
        err instanceof Error ? err.message : 'PDF faylni yuklashda xatolik yuz berdi.'
      );
    } finally {
      setLbPdfUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveLibraryBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setLbModalError(null);
    if (!lbTitle.trim() || !lbAuthor.trim() || !lbDescription.trim()) {
      setLbModalError('Kitob nomi, muallif va tavsif maydonlarini to‘ldiring.');
      return;
    }
    if (!lbPdfUrl.trim()) {
      setLbModalError(
        lbSourceType === 'upload'
          ? 'Iltimos, .pdf formatidagi faylni yuklang.'
          : 'Iltimos, PDF fayl havolasini (URL) kiriting.'
      );
      return;
    }
    setSubmitting(true);
    try {
      const chaptersSummary = lbChaptersText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const validQuizQuestions = lbQuizQuestions.filter(
        (q) => q.question.trim() && q.options.filter((o) => o.trim()).length >= 2
      );
      await saveLibraryBookByAdmin({
        admin: profile,
        existingBook: editingBook,
        title: lbTitle,
        author: lbAuthor,
        category: lbCategory,
        gradeLabel: lbGradeLabel,
        subject: lbSubject,
        description: lbDescription,
        pdfUrl: lbPdfUrl,
        pagesCount: lbPagesCount,
        totalCopies: lbTotalCopies,
        quizQuestions: validQuizQuestions,
        chaptersSummary,
        fileName: lbFileName,
        fileSizeKb: lbFileSizeKb,
        sourceType: lbSourceType,
        isPublished: lbIsPublished,
      });
      setLibModalOpen(false);
      notifyBanner('success', `«${lbTitle.trim()}» PDF kitobi saqlandi.`);
    } catch (err) {
      setLbModalError(err instanceof Error ? err.message : 'Kitobni saqlashda xatolik yuz berdi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolveReservation = async (
    res: LibraryReservation,
    nextStatus: 'returned' | 'cancelled'
  ) => {
    setResolvingResId(res.id);
    try {
      await resolveLibraryReservationByAdmin({
        admin: profile,
        reservation: res,
        nextStatus,
      });
      notifyBanner(
        'success',
        nextStatus === 'returned'
          ? `«${res.bookTitle}» kitobi qaytarilgan deb belgilandi.`
          : `«${res.bookTitle}» broni bekor qilindi.`
      );
    } catch (err) {
      notifyBanner('error', formatFirestoreErrorUz(err, 'Bron holatini yangilashda xatolik.'));
    } finally {
      setResolvingResId(null);
    }
  };

  const handleToggleBookPublish = async (book: LibraryBook) => {
    const nextState = !(book.isPublished !== false);
    setSubmitting(true);
    try {
      await toggleLibraryBookPublishByAdmin(profile, book, nextState);
      notifyBanner(
        'success',
        nextState
          ? `«${book.title}» o‘quvchilar uchun nashr etildi.`
          : `«${book.title}» qoralamaga o‘tkazildi.`
      );
    } catch (err) {
      notifyBanner('error', err instanceof Error ? err.message : 'Holatni yangilashda xatolik.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDeleteBook = async () => {
    if (!confirmDeleteBook) return;
    const target = confirmDeleteBook;
    setSubmitting(true);
    try {
      await deleteLibraryBookByAdmin(profile, target);
      setConfirmDeleteBook(null);
      if (previewingBook?.id === target.id) {
        setPreviewingBook(null);
      }
      notifyBanner('success', `«${target.title}» kutubxonadan o‘chirildi.`);
    } catch (err) {
      notifyBanner('error', err instanceof Error ? err.message : 'Kitobni o‘chirishda xatolik.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handlers: Admin IDUM Coin Store CRUD
  const openCreateRewardModal = () => {
    setEditingReward(null);
    setRwTitle('');
    setRwDescription('');
    setRwCostCoins(100);
    setRwStock(15);
    setRwCategory('gift');
    setRwIconName('Gift');
    setRwImageUrl('');
    setRwIsActive(true);
    setRwModalError(null);
    setStoreModalOpen(true);
  };

  const openEditRewardModal = (item: RewardItem) => {
    setEditingReward(item);
    setRwTitle(item.title);
    setRwDescription(item.description);
    setRwCostCoins(item.costCoins);
    setRwStock(typeof item.stock === 'number' ? item.stock : 15);
    setRwCategory(item.category);
    setRwIconName(item.iconName || 'Gift');
    setRwImageUrl(item.imageUrl || '');
    setRwIsActive(item.isActive !== false);
    setRwModalError(null);
    setStoreModalOpen(true);
  };

  const handleRewardImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRwImageUploading(true);
    setRwModalError(null);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setRwImageUrl(compressed);
    } catch (err) {
      setRwModalError(err instanceof Error ? err.message : 'Rasmni yuklashda xatolik.');
    } finally {
      setRwImageUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveRewardItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setRwModalError(null);
    if (rwTitle.trim().length < 2 || rwDescription.trim().length < 2) {
      setRwModalError('Sovg‘a nomi va tavsifini kamida 2 ta belgi bilan kiriting.');
      return;
    }
    setSubmitting(true);
    try {
      await saveRewardItemByAdmin({
        admin: profile,
        existingReward: editingReward,
        title: rwTitle,
        description: rwDescription,
        costCoins: rwCostCoins,
        stock: rwStock,
        category: rwCategory,
        iconName: rwIconName,
        imageUrl: rwImageUrl,
        isActive: rwIsActive,
      });
      setStoreModalOpen(false);
      notifyBanner('success', `«${rwTitle.trim()}» Coin do‘koniga saqlandi.`);
    } catch (err) {
      setRwModalError(formatFirestoreErrorUz(err, 'Sovg‘ani saqlashda xatolik.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleRewardActive = async (item: RewardItem) => {
    setSubmitting(true);
    try {
      await saveRewardItemByAdmin({
        admin: profile,
        existingReward: item,
        title: item.title,
        description: item.description,
        costCoins: item.costCoins,
        stock: typeof item.stock === 'number' ? item.stock : 15,
        category: item.category,
        iconName: item.iconName || 'Gift',
        imageUrl: item.imageUrl || '',
        isActive: !(item.isActive !== false),
      });
      notifyBanner(
        'success',
        item.isActive !== false
          ? `«${item.title}» do‘kondan vaqtincha yashirildi.`
          : `«${item.title}» do‘konda faollashtirildi.`
      );
    } catch (err) {
      notifyBanner('error', formatFirestoreErrorUz(err, 'Holatni o‘zgartirishda xatolik.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDeleteReward = async () => {
    if (!confirmDeleteReward) return;
    const target = confirmDeleteReward;
    setSubmitting(true);
    try {
      await deleteRewardItemByAdmin(profile, target);
      setConfirmDeleteReward(null);
      notifyBanner('success', `«${target.title}» Coin do‘konidan o‘chirildi.`);
    } catch (err) {
      notifyBanner('error', formatFirestoreErrorUz(err, 'Sovg‘ani o‘chirishda xatolik.'));
    } finally {
      setSubmitting(false);
    }
  };

  // Handlers: Sinf hayoti (Class Stories)
  const handleStoryImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStoryImageBusy(true);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setStoryImageUrl(compressed);
    } catch (err) {
      notifyBanner('error', err instanceof Error ? err.message : 'Rasmni yuklashda xatolik.');
    } finally {
      setStoryImageBusy(false);
      e.target.value = '';
    }
  };

  const handlePublishClassStory = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetClass = storyClassId === 'all' ? null : classes.find((c) => c.id === storyClassId);
    const className = storyClassId === 'all' ? 'Barcha sinflar' : targetClass?.name || storyClassId;
    setSubmitting(true);
    try {
      await createClassStoryByStaff({
        author: profile,
        classId: storyClassId,
        className,
        category: storyCategory,
        title: storyTitle,
        content: storyContent,
        imageUrl: storyImageUrl,
      });
      setStoryTitle('');
      setStoryContent('');
      setStoryImageUrl('');
      notifyBanner('success', '«Sinf hayoti» posti muvaffaqiyatli e’lon qilindi!');
    } catch (err) {
      notifyBanner('error', formatFirestoreErrorUz(err, 'Postni saqlashda xatolik.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClassStory = async (story: ClassStory) => {
    setSubmitting(true);
    try {
      await deleteClassStoryByStaff(profile, story);
      notifyBanner('success', `«${story.title}» posti o‘chirildi.`);
    } catch (err) {
      notifyBanner('error', formatFirestoreErrorUz(err, 'Postni o‘chirishda xatolik.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout
      profile={profile}
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onSignOut={() => signOutAccount()}
      unreadNotificationsCount={unreadNotifs}
      onNotificationBellClick={() => setActiveTab('overview')}
      onProfileClick={() => setActiveTab('profile')}
    >
      {feedback && (
        <div
          className={`mb-5 p-4 rounded-xl border text-sm flex items-center justify-between gap-3 ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'error' ? (
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 1: BOSHQARUV VA BILDIRISHNOMALAR */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Executive KPI Row */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-slate-500">Tasdiqlangan o‘quvchilar</p>
              <p className="font-mono-num text-2xl font-bold text-slate-900 mt-1.5">
                {approvedStudents.length}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">Faol kontingent</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-slate-500">Kutilayotgan arizalar</p>
              <p className="font-mono-num text-2xl font-bold text-amber-600 mt-1.5">
                {pendingStudents.length}
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('users');
                  setUsersSubTab('pending');
                }}
                className="text-[11px] font-semibold text-blue-700 hover:underline mt-0.5"
              >
                Ko‘rib chiqish →
              </button>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-slate-500">O‘qituvchilar</p>
              <p className="font-mono-num text-2xl font-bold text-slate-900 mt-1.5">
                {teachers.filter((t) => t.isActive).length}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">Jami {teachers.length} ta</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-slate-500">Sinflar va jadval</p>
              <p className="font-mono-num text-2xl font-bold text-slate-900 mt-1.5">{classes.length}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">{schedules.length} ta dars</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-slate-500">3+ qizil belgi (Tekshiruv)</p>
              <p className="font-mono-num text-2xl font-bold text-red-600 mt-1.5">
                {pendingCases.length}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">Tasdiq kutilmoqda</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-slate-500">Inspektorlar / E’tiroz</p>
              <p className="font-mono-num text-2xl font-bold text-blue-800 mt-1.5">
                {activeInspectors.length} / {pendingAppealsCount}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">Inspektor / Faol e’tiroz</p>
            </div>
          </div>

          {/* Analytics Charts Row (Real Firestore Data) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <GradeDistributionChart grades={grades} />
            <ClassPopulationChart classes={classes} students={approvedStudents} schedules={schedules} />
          </div>

          {/* 3+ RED FLAG VERIFICATION QUEUE -> FORWARD TO PROFILAKTIKA INSPEKTORI */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Maktab mas’uli tekshiruvi: 3+ qizil ogohlantirish holatlari
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    O‘quvchida 3 ta qizil belgi to‘planganda avval maktab mas’uli tekshiradi va tasdiqlaganidan keyin Profilaktika inspektoriga yuboradi
                  </p>
                </div>
              </div>
              <span className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-md bg-red-50 text-red-700 border border-red-200 shrink-0 self-start">
                {pendingCases.length} ta tekshiruv
              </span>
            </div>

            {pendingCases.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                Hozircha tasdiqlash kutayotgan 3+ qizil belgili holatlar yo‘q.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-2.5 pr-4">O‘quvchi</th>
                      <th className="py-2.5 pr-4">Sinf</th>
                      <th className="py-2.5 pr-4">Qizil belgilar</th>
                      <th className="py-2.5 pr-4">Oxirgi sabab</th>
                      <th className="py-2.5 text-right">Mas’ul qarori</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pendingCases.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="py-3 pr-4 font-bold text-slate-900 whitespace-nowrap">
                          {c.studentName}
                        </td>
                        <td className="py-3 pr-4 text-slate-700 whitespace-nowrap">{c.className}</td>
                        <td className="py-3 pr-4 font-mono-num font-bold text-red-600 whitespace-nowrap">
                          {c.redFlagCount} ta
                        </td>
                        <td className="py-3 pr-4 text-slate-700 max-w-md">{c.triggerReason}</td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openReviewCaseModal(c, 'forward')}
                              className="px-3 py-1.5 rounded-lg bg-[#081121] text-white text-xs font-semibold hover:bg-blue-900"
                            >
                              Tasdiqlab inspektorga yuborish
                            </button>
                            <button
                              type="button"
                              onClick={() => openReviewCaseModal(c, 'dismiss')}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100"
                            >
                              Maktabda hal qilish
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Notifications Center with Search & Filter */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Maktab bildirishnomalari markazi
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Psixolog, sinf rahbari (3 ta 0 ball), inspektor va yangi arizalar tarixi
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={notifSearch}
                    onChange={(e) => setNotifSearch(e.target.value)}
                    placeholder="Qidirish..."
                    className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900 w-44"
                  />
                </div>
                <select
                  value={notifFilter}
                  onChange={(e) => setNotifFilter(e.target.value as 'all' | 'unread' | 'alerts')}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white text-slate-800"
                >
                  <option value="all">Barchasi ({notifications.length})</option>
                  <option value="unread">O‘qilmagan ({unreadNotifs})</option>
                  <option value="alerts">Ogohlantirishlar</option>
                </select>
              </div>
            </div>

            {filteredNotifications.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Bildirishnomalar topilmadi.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
                {filteredNotifications.map((n) => (
                  <div
                    key={n.id}
                    className={`py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      !n.isRead ? 'bg-blue-50/40 -mx-2 px-2 rounded-lg' : ''
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {n.type === 'red_flag_alert' || n.type === 'inspector_case_forwarded' ? (
                          <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                        ) : n.type === 'zero_streak_alert' ? (
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                        ) : (
                          <Bell className="w-4 h-4 text-blue-700 shrink-0" />
                        )}
                        <span className="text-sm font-bold text-slate-900">{n.title}</span>
                        {!n.isRead && <span className="text-xs font-bold text-blue-700">· Yangi</span>}
                      </div>
                      <p className="text-xs text-slate-700">{n.message}</p>
                      <p className="text-[11px] text-slate-500">
                        Qabul qiluvchi:{' '}
                        {n.recipientRole === 'psychologist'
                          ? 'Maktab psixologi / mas’ul'
                          : n.recipientRole === 'homeroom_teacher'
                            ? 'Sinf rahbari'
                            : n.recipientRole === 'inspector'
                              ? 'Profilaktika inspektori'
                              : n.recipientRole === 'admin'
                                ? 'Administrator'
                                : n.recipientRole}
                        {n.className ? ` · ${n.className}` : ''}
                      </p>
                    </div>
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-white shrink-0 self-start sm:self-center"
                      >
                        O‘qildi
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SINFLAR BOSHQARUVI (DARS JADVALI SHU BO'LIM ICHIDA!) */}
      {activeTab === 'classes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Dynamic Classes List */}
          <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Sinflar ({classes.length})</h2>
              </div>
              <button
                type="button"
                onClick={openCreateClassModal}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#081121] text-white text-xs font-semibold hover:bg-blue-900"
              >
                <Plus className="w-3.5 h-3.5" />
                Yangi sinf
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={classSearch}
                onChange={(e) => setClassSearch(e.target.value)}
                placeholder="Sinfni izlash..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
              />
            </div>

            {filteredClasses.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-slate-200 rounded-xl">
                <GraduationCap className="w-7 h-7 text-slate-300 mx-auto mb-1.5" />
                <p className="text-xs text-slate-500">Sinf topilmadi</p>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-0.5">
                {filteredClasses.map((cls) => {
                  const isSelected = cls.id === selectedClassId;
                  const studentCount = approvedStudents.filter((s) => s.classId === cls.id).length;
                  return (
                    <div
                      key={cls.id}
                      className={`rounded-xl border p-3 transition-colors ${
                        isSelected
                          ? 'bg-[#081121] text-white border-[#081121]'
                          : 'bg-white text-slate-900 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedClassId(cls.id)}
                          className="text-left flex-1 min-w-0"
                        >
                          <p className="text-sm font-bold truncate">{cls.name}</p>
                          <p
                            className={`text-[11px] mt-0.5 truncate ${
                              isSelected ? 'text-slate-300' : 'text-slate-500'
                            }`}
                          >
                            {studentCount} o‘quvchi · Xona: {cls.room || '—'}
                          </p>
                        </button>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            aria-label="Sinfni tahrirlash"
                            onClick={() => openEditClassModal(cls)}
                            className={`p-1.5 rounded-lg ${
                              isSelected ? 'hover:bg-white/15 text-slate-200' : 'hover:bg-slate-200 text-slate-600'
                            }`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Sinfni o'chirish"
                            onClick={() => handleDeleteClass(cls)}
                            className={`p-1.5 rounded-lg ${
                              isSelected ? 'hover:bg-red-500/30 text-red-200' : 'hover:bg-red-50 text-red-600'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Selected Class Detail + Weekly Timetable Matrix */}
          <div className="lg:col-span-9 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            {!activeClass ? (
              <div className="py-16 text-center">
                <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-slate-900">Sinfni tanlang yoki yarating</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Dars jadvali, o‘quvchilar va o‘qituvchilar shu bo‘limning ichida boshqariladi.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Selected Class Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      {activeClass.name} sinfi boshqaruvi
                    </h2>
                    <p className="text-xs text-slate-600 mt-1">
                      O‘quv yili: {activeClass.academicYear} · Xona: {activeClass.room || 'Belgilanmagan'} · Sinf rahbari:{' '}
                      {activeClass.homeroomTeacherName || 'Belgilanmagan'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditClassModal(activeClass)}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      Sinf sozlamalari
                    </button>
                    <button
                      type="button"
                      onClick={() => openCreateScheduleModal()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#081121] text-white text-xs font-semibold hover:bg-blue-900"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Dars qo‘shish
                    </button>
                  </div>
                </div>

                {/* Class Inner Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setClassSubTab('schedule')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        classSubTab === 'schedule' ? 'bg-[#081121] text-white' : 'text-slate-700'
                      }`}
                    >
                      Dars jadvali ({activeClassSchedules.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setClassSubTab('students')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        classSubTab === 'students' ? 'bg-[#081121] text-white' : 'text-slate-700'
                      }`}
                    >
                      O‘quvchilar ({activeClassStudents.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setClassSubTab('teachers')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        classSubTab === 'teachers' ? 'bg-[#081121] text-white' : 'text-slate-700'
                      }`}
                    >
                      O‘qituvchilar ({activeClass.teacherIds.length})
                    </button>
                  </div>

                  {classSubTab === 'schedule' && (
                    <div className="flex gap-1 p-1 bg-slate-100 rounded-lg text-xs">
                      <button
                        type="button"
                        onClick={() => setScheduleViewMode('matrix')}
                        className={`px-3 py-1 rounded-md font-semibold ${
                          scheduleViewMode === 'matrix' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        Haftalik jadval
                      </button>
                      <button
                        type="button"
                        onClick={() => setScheduleViewMode('day')}
                        className={`px-3 py-1 rounded-md font-semibold ${
                          scheduleViewMode === 'day' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        Kunlik ro‘yxat
                      </button>
                    </div>
                  )}
                </div>

                {/* SUB-TAB A: DARS JADVALI */}
                {classSubTab === 'schedule' && (
                  <>
                    {scheduleViewMode === 'matrix' ? (
                      <div className="overflow-x-auto border border-slate-200 rounded-xl">
                        <table className="w-full text-left border-collapse min-w-[780px]">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700">
                              <th className="py-2.5 px-3 w-24 border-r border-slate-200">Dars</th>
                              {DAYS_OF_WEEK.map((d) => (
                                <th key={d.value} className="py-2.5 px-3 border-r last:border-r-0 border-slate-200">
                                  {d.label}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 text-xs">
                            {[1, 2, 3, 4, 5, 6, 7].map((order) => (
                              <tr key={order}>
                                <td className="py-2.5 px-3 bg-slate-50/70 border-r border-slate-200 align-top">
                                  <p className="font-mono-num font-bold text-slate-900">{order}-dars</p>
                                  <p className="font-mono-num text-[10px] text-slate-500 mt-0.5">
                                    {DEFAULT_LESSON_TIMES[order]?.start}
                                  </p>
                                </td>
                                {DAYS_OF_WEEK.map((d) => {
                                  const cell = activeClassSchedules.find(
                                    (s) => s.dayOfWeek === d.value && s.lessonOrder === order
                                  );
                                  return (
                                    <td
                                      key={d.value}
                                      className="p-2 border-r last:border-r-0 border-slate-200 align-top"
                                    >
                                      {cell ? (
                                        <div className="rounded-lg bg-blue-50/80 border border-blue-200/80 p-2 space-y-1 group">
                                          <div className="flex items-start justify-between gap-1">
                                            <p className="font-bold text-slate-900 leading-tight">
                                              {cell.subject}
                                            </p>
                                            <div className="flex items-center gap-0.5 shrink-0">
                                              <button
                                                type="button"
                                                onClick={() => openEditScheduleModal(cell)}
                                                className="p-0.5 text-slate-500 hover:text-blue-700"
                                                aria-label="Tahrirlash"
                                              >
                                                <Edit3 className="w-3 h-3" />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => deleteScheduleEntryByAdmin(profile, cell)}
                                                className="p-0.5 text-slate-400 hover:text-red-600"
                                                aria-label="O'chirish"
                                              >
                                                <Trash2 className="w-3 h-3" />
                                              </button>
                                            </div>
                                          </div>
                                          <p className="text-[11px] text-slate-600 truncate">
                                            {cell.teacherName}
                                          </p>
                                          <p className="font-mono-num text-[10px] font-semibold text-blue-800">
                                            {cell.room}-xona · {cell.startTime}
                                          </p>
                                          {cell.homework && (
                                            <p className="text-[10px] text-amber-800 bg-amber-50/90 border border-amber-200/80 rounded px-1.5 py-0.5 truncate" title={cell.homework}>
                                              Vazifa: {cell.homework}
                                            </p>
                                          )}
                                        </div>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => openCreateScheduleModal(d.value, order)}
                                          className="w-full h-14 rounded-lg border border-dashed border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 text-slate-400 hover:text-blue-700 flex items-center justify-center transition-colors"
                                          title="Dars qo‘shish"
                                        >
                                          <Plus className="w-3.5 h-3.5" />
                                        </button>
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
                              onClick={() => setSelectedDay(d.value)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                selectedDay === d.value
                                  ? 'bg-blue-700 text-white'
                                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              }`}
                            >
                              {d.label}
                            </button>
                          ))}
                        </div>

                        {activeClassSchedules.filter((s) => s.dayOfWeek === selectedDay).length === 0 ? (
                          <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl text-sm text-slate-500">
                            {DAYS_OF_WEEK.find((d) => d.value === selectedDay)?.label} kuni uchun dars yo‘q.
                          </div>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-sm">
                              <thead>
                                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                                  <th className="py-2.5 pr-4">Tartib</th>
                                  <th className="py-2.5 pr-4">Vaqt</th>
                                  <th className="py-2.5 pr-4">Fan</th>
                                  <th className="py-2.5 pr-4">O‘qituvchi</th>
                                  <th className="py-2.5 pr-4">Xona</th>
                                  <th className="py-2.5 pr-4">Uyga vazifa</th>
                                  <th className="py-2.5 text-right">Boshqarish</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {activeClassSchedules
                                  .filter((s) => s.dayOfWeek === selectedDay)
                                  .map((entry) => (
                                    <tr key={entry.id} className="hover:bg-slate-50">
                                      <td className="py-3 pr-4 font-mono-num font-bold text-blue-800">
                                        {entry.lessonOrder}-dars
                                      </td>
                                      <td className="py-3 pr-4 font-mono-num text-slate-700 whitespace-nowrap">
                                        {entry.startTime}–{entry.endTime}
                                      </td>
                                      <td className="py-3 pr-4 font-semibold text-slate-900">{entry.subject}</td>
                                      <td className="py-3 pr-4 text-slate-700">{entry.teacherName}</td>
                                      <td className="py-3 pr-4 font-mono-num text-slate-800">{entry.room}</td>
                                      <td className="py-3 pr-4 text-xs text-slate-600 max-w-[200px] truncate">
                                        {entry.homework || '—'}
                                      </td>
                                      <td className="py-3 text-right whitespace-nowrap">
                                        <button
                                          type="button"
                                          onClick={() => openEditScheduleModal(entry)}
                                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200 mr-1"
                                        >
                                          <Edit3 className="w-4 h-4" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => deleteScheduleEntryByAdmin(profile, entry)}
                                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                                        >
                                          <Trash2 className="w-4 h-4" />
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
                  </>
                )}

                {/* SUB-TAB B: STUDENTS IN CLASS */}
                {classSubTab === 'students' && (
                  <div className="space-y-4">
                    {/* Roster Toolbar: Search + Add Student */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="relative flex-1 max-w-sm">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={rosterSearch}
                          onChange={(e) => setRosterSearch(e.target.value)}
                          placeholder="Ism, familiya yoki tartib raqami..."
                          className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={openAddRosterStudentModal}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#081121] text-white text-xs font-semibold hover:bg-blue-900 shrink-0"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        O‘quvchi qo‘shish
                      </button>
                    </div>

                    {/* Transfer existing student from another class */}
                    <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                      <div className="flex-1">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Boshqa sinfdagi o‘quvchini {activeClass.name} sinfiga o‘tkazish
                        </label>
                        <select
                          value={assignStudentId}
                          onChange={(e) => setAssignStudentId(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-900"
                        >
                          <option value="">O‘quvchini tanlang...</option>
                          {approvedStudents
                            .filter((s) => s.classId !== activeClass.id)
                            .map((s) => (
                              <option key={s.uid} value={s.uid}>
                                {s.lastName} {s.firstName} (hozirgi sinfi: {s.className})
                              </option>
                            ))}
                        </select>
                      </div>
                      <button
                        type="button"
                        disabled={!assignStudentId || submitting}
                        onClick={handleAssignStudentToSelectedClass}
                        className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-100 disabled:opacity-50"
                      >
                        Sinfga o‘tkazish
                      </button>
                    </div>

                    {/* Duplicate name admin review notice */}
                    {Array.from(duplicateRosterNames.values()).some((cnt) => cnt > 1) && (
                      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold">Bir xil ism-familiyali yozuvlar aniqlandi</p>
                          <p className="text-amber-800 mt-0.5">
                            Ushbu sinf ro‘yxatida bir xil ism-familiyali o‘quvchilar mavjud (masalan, 24- va 25-yozuvlar).
                            Ular avtomatik birlashtirilmagan — administrator tekshirishi uchun alohida saqlanmoqda.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Missing order numbers note for 10-B (#22 and #26) */}
                    {activeClass.name.trim().toLowerCase() === '10-b' &&
                      (!activeClassStudents.some((s) => s.orderNumber === 22) ||
                        !activeClassStudents.some((s) => s.orderNumber === 26)) && (
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                          Ma’lumot: Taqdim etilgan dastlabki ro‘yxatda 22- va 26-raqamlar mavjud emas (jami {activeClassStudents.length} ta yozuv).
                          Agar kerak bo‘lsa, «O‘quvchi qo‘shish» tugmasi orqali qo‘shishingiz mumkin.
                        </div>
                      )}

                    {filteredActiveClassStudents.length === 0 ? (
                      <p className="text-sm text-slate-500 py-8 text-center">
                        {activeClassStudents.length === 0
                          ? 'Bu sinfda tasdiqlangan o‘quvchilar yo‘q.'
                          : 'Qidiruv bo‘yicha o‘quvchi topilmadi.'}
                      </p>
                    ) : (
                      <div className="overflow-x-auto border border-slate-200 rounded-xl">
                        <table className="w-full text-left border-collapse text-sm">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                              <th className="py-2.5 px-3 w-14">№</th>
                              <th className="py-2.5 px-3">Familiya va ism</th>
                              <th className="py-2.5 px-3">Akkaunt holati</th>
                              <th className="py-2.5 px-3">Ko‘rsatkichlar</th>
                              <th className="py-2.5 px-3 text-right">Boshqarish</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredActiveClassStudents.map((s, idx) => {
                              const nameKey = `${s.lastName.trim().toLowerCase()}|${s.firstName.trim().toLowerCase()}`;
                              const isDuplicateName = (duplicateRosterNames.get(nameKey) || 0) > 1;
                              const isLinkedAccount = userUidsSet.has(s.uid) || s.accountStatus === 'linked';
                              return (
                                <tr key={s.uid} className="hover:bg-slate-50">
                                  <td className="py-3 px-3 font-mono-num font-semibold text-slate-500">
                                    {s.orderNumber ?? idx + 1}
                                  </td>
                                  <td className="py-3 px-3">
                                    <div className="flex flex-wrap items-center gap-2">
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
                                        className="font-semibold text-slate-900 hover:text-blue-700 hover:underline text-left"
                                      >
                                        {s.lastName} {s.firstName}
                                      </button>
                                      {isDuplicateName && (
                                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                                          Takroriy ism · #{s.orderNumber ?? idx + 1}
                                        </span>
                                      )}
                                    </div>
                                    {s.notes && (
                                      <p className="text-[11px] text-slate-500 mt-0.5">{s.notes}</p>
                                    )}
                                  </td>
                                  <td className="py-3 px-3">
                                    {isLinkedAccount ? (
                                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        Akkaunt ulangan
                                      </span>
                                    ) : (
                                      <span className="text-xs font-medium text-slate-500">
                                        Ro‘yxatdan o‘tmagan
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-3 px-3 text-xs text-slate-600 font-mono-num whitespace-nowrap">
                                    Qizil: {s.activeRedFlags} · 0-ball: {s.consecutiveZeros}
                                  </td>
                                  <td className="py-3 px-3 text-right whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() => openEditRosterStudentModal(s)}
                                      className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200 mr-1"
                                      aria-label="O‘quvchini tahrirlash"
                                    >
                                      <Edit3 className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeletingRosterStudent(s)}
                                      className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                                      aria-label="O‘quvchini o‘chirish"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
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

                {/* SUB-TAB C: TEACHERS IN CLASS */}
                {classSubTab === 'teachers' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-slate-600">
                        Ushbu sinfga biriktirilgan fan o‘qituvchilari va sinf rahbari
                      </p>
                      <button
                        type="button"
                        onClick={() => openEditClassModal(activeClass)}
                        className="px-3.5 py-2 rounded-lg bg-[#081121] text-white text-xs font-semibold hover:bg-blue-900"
                      >
                        O‘qituvchilarni tahrirlash
                      </button>
                    </div>
                    {activeClass.teacherIds.length === 0 ? (
                      <p className="text-sm text-slate-500 py-8 text-center">
                        O‘qituvchilar biriktirilmagan.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {teachers
                          .filter((t) => activeClass.teacherIds.includes(t.uid))
                          .map((t) => (
                            <div
                              key={t.uid}
                              className="border border-slate-200 rounded-xl p-4 flex items-center justify-between"
                            >
                              <div>
                                <p className="text-sm font-bold text-slate-900">
                                  {t.firstName} {t.lastName}
                                </p>
                                <p className="text-xs text-slate-600">{t.subject}</p>
                              </div>
                              {activeClass.homeroomTeacherId === t.uid && (
                                <span className="text-xs font-bold text-blue-700">Sinf rahbari</span>
                              )}
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: FOYDALANUVCHILAR (TASDIQLASH, O'QUVCHILAR, PROFILAKTIKA INSPEKTORLARI) */}
      {activeTab === 'users' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setUsersSubTab('pending')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  usersSubTab === 'pending' ? 'bg-[#081121] text-white' : 'text-slate-700'
                }`}
              >
                Tasdiq kutayotganlar ({pendingStudents.length + pendingParents.length})
              </button>
              <button
                type="button"
                onClick={() => setUsersSubTab('students')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  usersSubTab === 'students' ? 'bg-[#081121] text-white' : 'text-slate-700'
                }`}
              >
                Barcha o‘quvchilar ({users.filter((u) => u.role === 'student').length})
              </button>
              <button
                type="button"
                onClick={() => setUsersSubTab('parents')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  usersSubTab === 'parents' ? 'bg-[#081121] text-white' : 'text-slate-700'
                }`}
              >
                Ota-onalar ({allParents.length})
              </button>
              <button
                type="button"
                onClick={() => setUsersSubTab('inspectors')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  usersSubTab === 'inspectors' ? 'bg-[#081121] text-white' : 'text-slate-700'
                }`}
              >
                Profilaktika inspektorlari ({inspectors.length})
              </button>
              <button
                type="button"
                onClick={() => setUsersSubTab('reset_requests')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  usersSubTab === 'reset_requests' ? 'bg-[#081121] text-white' : 'text-slate-700'
                }`}
              >
                Parol tiklash so‘rovlari ({pendingResetRequests.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Ism, login yoki sinf..."
                  className="pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 w-52"
                />
              </div>
              {usersSubTab === 'students' && (
                <>
                  <select
                    value={studentClassFilter}
                    onChange={(e) => setStudentClassFilter(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-semibold"
                  >
                    <option value="all">Barcha sinflar</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={studentStatusFilter}
                    onChange={(e) =>
                      setStudentStatusFilter(
                        e.target.value as 'all' | 'approved' | 'pending' | 'rejected'
                      )
                    }
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-semibold"
                  >
                    <option value="all">Barcha holatlar</option>
                    <option value="approved">Tasdiqlangan</option>
                    <option value="pending">Kutilmoqda</option>
                    <option value="rejected">Rad etilgan</option>
                  </select>
                </>
              )}
              {usersSubTab === 'inspectors' && (
                <button
                  type="button"
                  onClick={openCreateInspectorModal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#081121] text-white text-xs font-semibold hover:bg-blue-900"
                >
                  <UserPlus className="w-4 h-4" />
                  Inspektor qo‘shish
                </button>
              )}
            </div>
          </div>

          {usersSubTab === 'pending' && (
            <div>
              {pendingStudents.length === 0 && pendingParents.length === 0 ? (
                <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl">
                  <UserCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm text-slate-600">
                    Tasdiqlash kutayotgan yangi o‘quvchilar yoki ota-onalar yo‘q.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {pendingParents
                    .filter((u) =>
                      `${u.firstName} ${u.lastName} ${u.childStudentName || ''} ${u.childClassName || ''}`
                        .toLowerCase()
                        .includes(userSearch.toLowerCase())
                    )
                    .map((u) => (
                      <div
                        key={u.uid}
                        className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-amber-50/40 -mx-2 px-2 rounded-xl"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-slate-900">
                              {u.firstName} {u.lastName}
                            </p>
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900">
                              Ota-ona
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">
                            Farzandi: <strong className="text-slate-900">{u.childStudentName || '—'}</strong> (
                            <strong className="text-slate-900">{u.childClassName || '—'}</strong>) · Tel:{' '}
                            {u.phone || '—'} · Login: {u.login}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => openApproveParentModal(u)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-600"
                          >
                            <Link2 className="w-3.5 h-3.5" />
                            Farzandga bog‘lab tasdiqlash
                          </button>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => {
                              setRejectingParent(u);
                              setParentRejectReason('');
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-300 text-red-700 text-xs font-semibold hover:bg-red-50"
                          >
                            <X className="w-3.5 h-3.5" />
                            Rad etish
                          </button>
                        </div>
                      </div>
                    ))}
                  {pendingStudents
                    .filter((u) =>
                      `${u.firstName} ${u.lastName} ${u.className || ''}`
                        .toLowerCase()
                        .includes(userSearch.toLowerCase())
                    )
                    .map((u) => (
                      <div
                        key={u.uid}
                        className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-slate-900">
                              {u.firstName} {u.lastName}
                            </p>
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-800">
                              O‘quvchi
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">
                            Sinf: <strong className="text-slate-900">{u.className || '—'}</strong> · Login: {u.login}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleApproveStudent(u)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-600"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Tasdiqlash
                          </button>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => {
                              setRejectingStudent(u);
                              setRejectionReason('');
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-300 text-red-700 text-xs font-semibold hover:bg-red-50"
                          >
                            <X className="w-3.5 h-3.5" />
                            Rad etish
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {usersSubTab === 'students' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-3 pr-4">Ism va familiya</th>
                    <th className="py-3 pr-4">Sinf</th>
                    <th className="py-3 pr-4">Login</th>
                    <th className="py-3 pr-4">Holat</th>
                    <th className="py-3 text-right">Boshqarish</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users
                    .filter((u) => u.role === 'student')
                    .filter((u) => studentClassFilter === 'all' || u.classId === studentClassFilter)
                    .filter((u) => studentStatusFilter === 'all' || u.status === studentStatusFilter)
                    .filter((u) =>
                      `${u.firstName} ${u.lastName} ${u.className || ''} ${u.login}`
                        .toLowerCase()
                        .includes(userSearch.toLowerCase())
                    )
                    .map((u) => (
                      <tr key={u.uid} className="hover:bg-slate-50">
                        <td className="py-3 pr-4 font-semibold text-slate-900">
                          <button
                            type="button"
                            onClick={() =>
                              setProfileLookup({
                                uid: u.uid,
                                fallback: u,
                              })
                            }
                            className="text-left hover:text-blue-700 hover:underline"
                          >
                            {u.firstName} {u.lastName}
                          </button>
                        </td>
                        <td className="py-3 pr-4 text-slate-700">{u.className || '—'}</td>
                        <td className="py-3 pr-4 text-slate-600">{u.login}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`text-xs font-bold ${
                              u.status === 'approved'
                                ? 'text-emerald-700'
                                : u.status === 'rejected'
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                            }`}
                          >
                            {u.status === 'approved'
                              ? 'Tasdiqlangan'
                              : u.status === 'rejected'
                                ? 'Rad etilgan'
                                : 'Kutilmoqda'}
                          </span>
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          {u.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => handleApproveStudent(u)}
                              className="px-3 py-1 rounded-lg bg-emerald-700 text-white text-xs font-semibold mr-2"
                            >
                              Tasdiqlash
                            </button>
                          )}
                          {u.status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => setRejectingStudent(u)}
                              className="px-3 py-1 rounded-lg border border-red-300 text-red-700 text-xs font-semibold"
                            >
                              Rad etish
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          {usersSubTab === 'inspectors' && (
            <div>
              {inspectors.length === 0 ? (
                <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl">
                  <ShieldAlert className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm text-slate-600 mb-3">
                    Hozircha Profilaktika inspektorlari qo‘shilmagan.
                  </p>
                  <button
                    type="button"
                    onClick={openCreateInspectorModal}
                    className="px-4 py-2 rounded-lg bg-[#081121] text-white text-xs font-semibold"
                  >
                    Birinchi inspektorni qo‘shish
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                        <th className="py-3 pr-4">Inspektor</th>
                        <th className="py-3 pr-4">Login / Email</th>
                        <th className="py-3 pr-4">Telegram</th>
                        <th className="py-3 pr-4">Holat</th>
                        <th className="py-3 text-right">Harakatlar</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {inspectors
                        .filter((ins) =>
                          `${ins.firstName} ${ins.lastName} ${ins.login}`
                            .toLowerCase()
                            .includes(userSearch.toLowerCase())
                        )
                        .map((ins) => (
                          <tr key={ins.uid} className="hover:bg-slate-50">
                            <td className="py-3 pr-4 font-bold text-slate-900">
                              <button
                                type="button"
                                onClick={() =>
                                  setProfileLookup({
                                    uid: ins.uid,
                                    fallback: ins,
                                  })
                                }
                                className="text-left hover:text-blue-700 hover:underline"
                              >
                                {ins.firstName} {ins.lastName}
                              </button>
                            </td>
                            <td className="py-3 pr-4 text-slate-600">{ins.login}</td>
                            <td className="py-3 pr-4 text-blue-700">{ins.telegram || '—'}</td>
                            <td className="py-3 pr-4">
                              <span
                                className={`text-xs font-bold ${
                                  ins.status === 'approved' ? 'text-emerald-700' : 'text-slate-500'
                                }`}
                              >
                                {ins.status === 'approved' ? 'Faol' : 'Nofaol'}
                              </span>
                            </td>
                            <td className="py-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => openEditInspectorModal(ins)}
                                className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200 mr-1"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteInspectorByAdmin(profile, ins)}
                                className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4" />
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

          {usersSubTab === 'reset_requests' && (
            <div className="space-y-4">
              {passwordResetRequests.length === 0 ? (
                <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl">
                  <KeyRound className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm text-slate-600">
                    Hozircha parol tiklash so‘rovlari kelib tushmagan.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {passwordResetRequests
                    .filter((req) =>
                      `${req.identifier} ${req.contactPhone || ''} ${req.role}`
                        .toLowerCase()
                        .includes(userSearch.toLowerCase())
                    )
                    .map((req) => (
                      <div
                        key={req.id}
                        className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-slate-900">
                              {req.identifier}
                            </span>
                            <span className="text-xs font-semibold text-blue-800 bg-blue-50 px-2 py-0.5 rounded-md">
                              {req.role === 'student'
                                ? 'O‘quvchi'
                                : req.role === 'parent'
                                  ? 'Ota-ona'
                                  : req.role === 'teacher'
                                    ? 'O‘qituvchi'
                                    : req.role === 'inspector'
                                      ? 'Inspektor'
                                      : 'Admin'}
                            </span>
                            <span className="text-xs font-medium text-slate-500">
                              Usul: {req.method === 'sms' ? 'SMS / Email' : 'Admin orqali'}
                            </span>
                          </div>
                          {req.contactPhone && (
                            <p className="text-xs text-slate-600 font-mono-num">
                              Telefon: {req.contactPhone}
                            </p>
                          )}
                          {req.resolutionNote && (
                            <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 mt-1">
                              Izoh: {req.resolutionNote}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`text-xs font-bold mr-2 ${
                              req.status === 'resolved'
                                ? 'text-emerald-700'
                                : req.status === 'rejected'
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                            }`}
                          >
                            {req.status === 'resolved'
                              ? 'Hal qilindi'
                              : req.status === 'rejected'
                                ? 'Rad etildi'
                                : 'Kutilmoqda'}
                          </span>
                          {req.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setResolvingResetReq(req);
                                  setResetDecisionStatus('resolved');
                                  setResetResolutionNote(
                                    'Foydalanuvchi bilan bog‘lanildi va kirish tiklandi.'
                                  );
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-600"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Hal qilindi
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setResolvingResetReq(req);
                                  setResetDecisionStatus('rejected');
                                  setResetResolutionNote('Foydalanuvchi ma’lumotlari tasdiqlanmadi.');
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-300 text-red-700 text-xs font-semibold hover:bg-red-50"
                              >
                                <X className="w-3.5 h-3.5" />
                                Rad etish
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {resolvingResetReq && (
            <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900">
                    {resetDecisionStatus === 'resolved'
                      ? 'Parol tiklash so‘rovini yopish'
                      : 'Parol tiklash so‘rovini rad etish'}
                  </h3>
                  <button type="button" onClick={() => setResolvingResetReq(null)}>
                    <X className="w-5 h-5 text-slate-400" />
                  </button>
                </div>
                <p className="text-xs text-slate-600">
                  Login/Email: <strong className="text-slate-900">{resolvingResetReq.identifier}</strong>
                  {resolvingResetReq.contactPhone ? ` · Tel: ${resolvingResetReq.contactPhone}` : ''}
                </p>
                <form onSubmit={handleResolveResetSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Administrator izohi
                    </label>
                    <textarea
                      rows={3}
                      required
                      maxLength={400}
                      value={resetResolutionNote}
                      onChange={(e) => setResetResolutionNote(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setResolvingResetReq(null)}
                      className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                    >
                      Bekor qilish
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className={`px-4 py-2 rounded-lg text-white text-xs font-semibold ${
                        resetDecisionStatus === 'resolved'
                          ? 'bg-emerald-700 hover:bg-emerald-600'
                          : 'bg-red-700 hover:bg-red-600'
                      }`}
                    >
                      {submitting ? 'Saqlanmoqda...' : 'Tasdiqlash'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: O'QITUVCHILAR (DEDICATED SIDEBAR TAB) */}
      {activeTab === 'teachers' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                O‘qituvchilar tarkibi ({teachers.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                O‘qituvchi hisoblari faqat administrator tomonidan yaratiladi va boshqariladi
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={teacherSearch}
                  onChange={(e) => setTeacherSearch(e.target.value)}
                  placeholder="Ism, fan yoki Telegram..."
                  className="pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs w-52"
                />
              </div>
              <select
                value={teacherStatusFilter}
                onChange={(e) =>
                  setTeacherStatusFilter(e.target.value as 'all' | 'active' | 'inactive')
                }
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-semibold"
              >
                <option value="all">Barchasi</option>
                <option value="active">Faol</option>
                <option value="inactive">Nofaol</option>
              </select>
              <button
                type="button"
                onClick={openCreateTeacherModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#081121] text-white text-xs font-semibold hover:bg-blue-900"
              >
                <UserPlus className="w-4 h-4" />
                O‘qituvchi qo‘shish
              </button>
            </div>
          </div>

          {filteredTeachers.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl">
              <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-600 mb-3">O‘qituvchilar topilmadi.</p>
              <button
                type="button"
                onClick={openCreateTeacherModal}
                className="px-4 py-2 rounded-lg bg-[#081121] text-white text-xs font-semibold"
              >
                O‘qituvchi qo‘shish
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-3 pr-4">O‘qituvchi</th>
                    <th className="py-3 pr-4">Fan</th>
                    <th className="py-3 pr-4">Biriktirilgan sinflar</th>
                    <th className="py-3 pr-4">Telegram</th>
                    <th className="py-3 pr-4">Holat</th>
                    <th className="py-3 text-right">Harakatlar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTeachers.map((t) => {
                    const assignedNames = classes
                      .filter((c) => (t.classIds || []).includes(c.id))
                      .map((c) => c.name);
                    return (
                      <tr key={t.uid} className="hover:bg-slate-50">
                        <td className="py-3 pr-4 font-bold text-slate-900">
                          <button
                            type="button"
                            onClick={() =>
                              setProfileLookup({
                                uid: t.uid,
                                fallback: {
                                  uid: t.uid,
                                  firstName: t.firstName,
                                  lastName: t.lastName,
                                  role: 'teacher',
                                  subject: t.subject,
                                  telegram: t.telegram,
                                  photoUrl: t.photoUrl,
                                },
                              })
                            }
                            className="text-left hover:text-blue-700 hover:underline"
                          >
                            {t.firstName} {t.lastName}
                          </button>
                        </td>
                        <td className="py-3 pr-4 text-slate-700">{t.subject}</td>
                        <td className="py-3 pr-4 text-xs text-slate-600">
                          {assignedNames.length > 0 ? assignedNames.join(', ') : 'Biriktirilmagan'}
                        </td>
                        <td className="py-3 pr-4 text-blue-700">{t.telegram || '—'}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`text-xs font-bold ${
                              t.isActive ? 'text-emerald-700' : 'text-slate-500'
                            }`}
                          >
                            {t.isActive ? 'Faol' : 'Nofaol'}
                          </span>
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditTeacherModal(t)}
                            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200 mr-1"
                            aria-label="Tahrirlash"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteTeacherByAdmin(profile, t)}
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                            aria-label="O'chirish"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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

      {/* TAB 5: NAZORAT VA TARIX */}
      {activeTab === 'monitoring' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setMonitoringSubTab('grades')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                  monitoringSubTab === 'grades' ? 'bg-[#081121] text-white' : 'text-slate-700'
                }`}
              >
                Baholar ({grades.length})
              </button>
              <button
                type="button"
                onClick={() => setMonitoringSubTab('behavior')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                  monitoringSubTab === 'behavior' ? 'bg-[#081121] text-white' : 'text-slate-700'
                }`}
              >
                Xulq-atvor ({behaviors.length})
              </button>
              <button
                type="button"
                onClick={() => setMonitoringSubTab('appeals')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                  monitoringSubTab === 'appeals' ? 'bg-[#081121] text-white' : 'text-slate-700'
                }`}
              >
                E’tirozlar ({appeals.length})
              </button>
              <button
                type="button"
                onClick={() => setMonitoringSubTab('cases')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                  monitoringSubTab === 'cases' ? 'bg-[#081121] text-white' : 'text-slate-700'
                }`}
              >
                Inspektor holatlari ({inspectorCases.length})
              </button>
              <button
                type="button"
                onClick={() => setMonitoringSubTab('trust_box')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                  monitoringSubTab === 'trust_box' ? 'bg-[#081121] text-white' : 'text-slate-700'
                }`}
              >
                Ishonch qutisi ({trustBoxMessages.length})
              </button>
              <button
                type="button"
                onClick={() => setMonitoringSubTab('rewards')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                  monitoringSubTab === 'rewards' ? 'bg-[#081121] text-white' : 'text-slate-700'
                }`}
              >
                IDUM Coin sovg‘alari ({rewardRedemptions.length})
              </button>
              <button
                type="button"
                onClick={() => setMonitoringSubTab('audit')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                  monitoringSubTab === 'audit' ? 'bg-[#081121] text-white' : 'text-slate-700'
                }`}
              >
                Audit tarixi ({auditLogs.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={monitoringSearch}
                  onChange={(e) => setMonitoringSearch(e.target.value)}
                  placeholder="O‘quvchi, fan yoki izoh..."
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs w-56"
                />
              </div>
              {monitoringSubTab === 'grades' && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={grades.length === 0}
                    onClick={() => handleExportAdminGrades('csv')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    Excel (CSV)
                  </button>
                  <button
                    type="button"
                    disabled={grades.length === 0}
                    onClick={() => handleExportAdminGrades('pdf')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0A1E3D] hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    PDF yuklab olish
                  </button>
                  <button
                    type="button"
                    onClick={() => setGradeSortAsc((v) => !v)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <ArrowUpDown className="w-3.5 h-3.5" />
                    Ball ({gradeSortAsc ? 'O‘sish' : 'Kamayish'})
                  </button>
                  <button
                    type="button"
                    onClick={openResetGradesModal}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-300 bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Baholarni tozalash
                  </button>
                </div>
              )}
            </div>
          </div>

          {monitoringSubTab === 'grades' && (
            <div className="overflow-x-auto">
              {grades.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">Baholar mavjud emas.</p>
              ) : (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-3 pr-4">O‘quvchi / Sinf</th>
                      <th className="py-3 pr-4">Fan / O‘qituvchi</th>
                      <th className="py-3 pr-4">Sana</th>
                      <th className="py-3 pr-4">Ball</th>
                      <th className="py-3 text-right">Nazorat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {grades
                      .filter((g) =>
                        `${g.studentName} ${g.className} ${g.subject} ${g.teacherName}`
                          .toLowerCase()
                          .includes(monitoringSearch.toLowerCase())
                      )
                      .sort((a, b) => (gradeSortAsc ? a.score - b.score : b.score - a.score))
                      .map((g) => (
                        <tr key={g.id} className="hover:bg-slate-50">
                          <td className="py-3 pr-4 font-semibold text-slate-900">
                            {g.studentName} · {g.className}
                          </td>
                          <td className="py-3 pr-4 text-slate-700">
                            {g.subject} ({g.teacherName})
                          </td>
                          <td className="py-3 pr-4 font-mono-num text-slate-600">{g.date}</td>
                          <td className="py-3 pr-4 font-mono-num font-bold text-slate-900">
                            {g.score} / 5
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingGrade(g);
                                setEditGradeScore(g.score);
                                setEditGradeComment(g.comment || '');
                              }}
                              className="px-3 py-1 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                            >
                              Tahrirlash
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {monitoringSubTab === 'behavior' && (
            <div className="divide-y divide-slate-100">
              {behaviors.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">Yozuvlar mavjud emas.</p>
              ) : (
                behaviors
                  .filter((b) =>
                    `${b.studentName} ${b.className} ${b.reason} ${b.teacherName}`
                      .toLowerCase()
                      .includes(monitoringSearch.toLowerCase())
                  )
                  .map((b) => (
                    <div key={b.id} className="py-3.5 flex items-start justify-between gap-4 text-sm">
                      <div>
                        <p className="font-semibold text-slate-900">
                          {b.studentName} ({b.className}) —{' '}
                          <span
                            className={
                              b.severity === 'red_flag'
                                ? 'text-red-700'
                                : b.severity === 'warning'
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                            }
                          >
                            {b.severity === 'red_flag'
                              ? 'Qizil belgi'
                              : b.severity === 'warning'
                                ? 'Ogohlantirish'
                                : 'Ijobiy'}
                          </span>
                        </p>
                        <p className="text-slate-700 mt-0.5">{b.reason}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {b.teacherName} · {b.date}
                        </p>
                      </div>
                    </div>
                  ))
              )}
            </div>
          )}

          {monitoringSubTab === 'appeals' && (
            <div className="divide-y divide-slate-100">
              {appeals.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">E’tirozlar mavjud emas.</p>
              ) : (
                appeals
                  .filter((a) =>
                    `${a.studentName} ${a.className} ${a.targetSummary} ${a.reason}`
                      .toLowerCase()
                      .includes(monitoringSearch.toLowerCase())
                  )
                  .map((a) => (
                    <div
                      key={a.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm"
                    >
                      <div>
                        <p className="font-bold text-slate-900">
                          {a.studentName} ({a.className}) · {a.targetSummary}
                        </p>
                        <p className="text-slate-700 mt-0.5">Sabab: {a.reason}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          O‘qituvchi: {a.teacherName} · Holat:{' '}
                          {a.status === 'pending'
                            ? 'Kutilmoqda'
                            : a.status === 'approved'
                              ? 'Qanoatlantirildi'
                              : 'Rad etildi'}
                        </p>
                      </div>
                      {a.status === 'pending' && (
                        <div className="flex gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              resolveAppealByStaff({
                                resolver: profile,
                                appeal: a,
                                decision: 'approved',
                                resolutionNote: 'Administrator tomonidan qanoatlantirildi',
                              })
                            }
                            className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold"
                          >
                            Qanoatlantirish
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              resolveAppealByStaff({
                                resolver: profile,
                                appeal: a,
                                decision: 'rejected',
                                resolutionNote: 'Administrator tomonidan rad etildi',
                              })
                            }
                            className="px-3 py-1.5 rounded-lg border border-red-300 text-red-700 text-xs font-semibold"
                          >
                            Rad etish
                          </button>
                        </div>
                      )}
                    </div>
                  ))
              )}
            </div>
          )}

          {monitoringSubTab === 'cases' && (
            <div className="space-y-6">
              {inspectorCases.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  Inspektor bilan bog‘liq holatlar mavjud emas.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                        <th className="py-3 pr-4">O‘quvchi</th>
                        <th className="py-3 pr-4">Sinf / Qizil belgi</th>
                        <th className="py-3 pr-4">Inspektor</th>
                        <th className="py-3 pr-4">Mas’ul izohi</th>
                        <th className="py-3 pr-4">Holat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {inspectorCases.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50">
                          <td className="py-3 pr-4 font-bold text-slate-900">{c.studentName}</td>
                          <td className="py-3 pr-4 text-slate-700 font-mono-num">
                            {c.className} · {c.redFlagCount} ta
                          </td>
                          <td className="py-3 pr-4 text-slate-700">{c.inspectorName || '—'}</td>
                          <td className="py-3 pr-4 text-xs text-slate-700 max-w-sm">
                            {c.officialNote || c.triggerReason}
                          </td>
                          <td className="py-3 pr-4 text-xs font-bold text-slate-800">{c.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {inspectorActions.length > 0 && (
                <div className="border-t border-slate-200 pt-4">
                  <h4 className="text-sm font-bold text-slate-900 mb-3">
                    Inspektor tomonidan ko‘rilgan choralar ({inspectorActions.length})
                  </h4>
                  <div className="divide-y divide-slate-100">
                    {inspectorActions.map((act) => (
                      <div key={act.id} className="py-2.5 text-xs">
                        <p className="font-bold text-slate-900">
                          {act.studentName} ({act.className}) — {act.actionType}
                        </p>
                        <p className="text-slate-600 mt-0.5">
                          {act.notes} · Inspektor: {act.inspectorName}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {monitoringSubTab === 'trust_box' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-200 px-4 py-3">
                <div className="flex items-center gap-2 text-xs text-slate-700">
                  <MessageSquareHeart className="w-4 h-4 text-[#F2BA1D]" />
                  <span>
                    Direktor va maktab psixologiga yo‘llangan murojaatlar. Anonim yuboruvchilar shaxsi sir saqlanadi.
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                  <Lock className="w-3.5 h-3.5" />
                  Maxfiy bo‘lim
                </span>
              </div>

              {trustBoxMessages.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  Ishonch qutisiga hali murojaatlar kelib tushmagan.
                </p>
              ) : (
                <div className="space-y-3.5">
                  {trustBoxMessages
                    .filter((m) =>
                      `${m.subject} ${m.category} ${m.message} ${m.isAnonymous ? 'anonim' : m.senderDisplayName}`
                        .toLowerCase()
                        .includes(monitoringSearch.toLowerCase())
                    )
                    .map((msg) => {
                      const displaySender = msg.isAnonymous ? 'Anonim o‘quvchi' : msg.senderDisplayName;
                      const selectedSt =
                        trustStatusDraft[msg.id] || (msg.status === 'new' ? 'in_review' : msg.status);
                      return (
                        <div
                          key={msg.id}
                          className={`rounded-xl border p-4 space-y-3 ${
                            msg.status === 'new'
                              ? 'border-amber-300 bg-amber-50/40'
                              : 'border-slate-200 bg-slate-50/40'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-bold text-slate-900">{msg.subject}</span>
                                <span className="text-xs font-semibold bg-slate-200/70 text-[#0A1E3D] px-2 py-0.5 rounded-md">
                                  {msg.category}
                                </span>
                                <span className="text-xs font-semibold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md">
                                  {msg.recipientRole === 'director'
                                    ? 'Maktab direktoriga'
                                    : msg.recipientRole === 'psychologist'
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

                          <p className="text-sm text-slate-800 bg-white border border-slate-200 rounded-xl p-3 leading-relaxed whitespace-pre-line">
                            {msg.message}
                          </p>

                          {msg.replyText && (
                            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs space-y-1">
                              <p className="font-bold text-emerald-900">
                                Yuborilgan javob ({msg.repliedByName || 'Mas’ul'}):
                              </p>
                              <p className="text-emerald-950">{msg.replyText}</p>
                            </div>
                          )}

                          <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
                            <select
                              value={selectedSt}
                              onChange={(e) =>
                                setTrustStatusDraft((prev) => ({
                                  ...prev,
                                  [msg.id]: e.target.value as TrustBoxStatus,
                                }))
                              }
                              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white text-slate-800"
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
                              placeholder="O‘quvchiga maxfiy javob yozing..."
                              className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                            />
                            <button
                              type="button"
                              disabled={trustBusyId === msg.id || !(trustReplyDraft[msg.id] || '').trim()}
                              onClick={() => handleReplyTrustBoxAdmin(msg)}
                              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#081121] text-white text-xs font-semibold hover:bg-blue-900 disabled:opacity-50"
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

          {monitoringSubTab === 'rewards' && (
            <div className="space-y-4">
              {rewardRedemptions.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  Hozircha IDUM Coin evaziga sovg‘a buyurtmalari kelib tushmagan.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                        <th className="py-3 pr-4">O‘quvchi</th>
                        <th className="py-3 pr-4">Sinf</th>
                        <th className="py-3 pr-4">Sovg‘a / Yo‘llanma</th>
                        <th className="py-3 pr-4">IDUM Coin</th>
                        <th className="py-3 pr-4">Holat</th>
                        <th className="py-3 text-right">Boshqarish</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rewardRedemptions
                        .filter((r) =>
                          `${r.studentName} ${r.className} ${r.rewardTitle}`
                            .toLowerCase()
                            .includes(monitoringSearch.toLowerCase())
                        )
                        .map((r) => (
                          <tr key={r.id} className="hover:bg-slate-50">
                            <td className="py-3 pr-4 font-semibold text-slate-900">{r.studentName}</td>
                            <td className="py-3 pr-4 text-slate-700">{r.className}</td>
                            <td className="py-3 pr-4 text-slate-800">{r.rewardTitle}</td>
                            <td className="py-3 pr-4 font-mono-num font-bold text-[#C69214]">
                              {r.costCoins} Coin
                            </td>
                            <td className="py-3 pr-4">
                              <span
                                className={`text-xs font-bold ${
                                  r.status === 'fulfilled'
                                    ? 'text-emerald-700'
                                    : r.status === 'cancelled'
                                      ? 'text-red-700'
                                      : 'text-amber-700'
                                }`}
                              >
                                {r.status === 'fulfilled'
                                  ? 'Topshirildi'
                                  : r.status === 'cancelled'
                                    ? 'Bekor qilindi'
                                    : 'Kutilmoqda'}
                              </span>
                            </td>
                            <td className="py-3 text-right whitespace-nowrap">
                              {r.status === 'pending' && (
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={rewardBusyId === r.id}
                                    onClick={() => handleUpdateRewardStatus(r, 'fulfilled')}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-600 disabled:opacity-50"
                                  >
                                    <Gift className="w-3.5 h-3.5" />
                                    Topshirildi
                                  </button>
                                  <button
                                    type="button"
                                    disabled={rewardBusyId === r.id}
                                    onClick={() => handleUpdateRewardStatus(r, 'cancelled')}
                                    className="px-3 py-1.5 rounded-lg border border-red-300 text-red-700 text-xs font-semibold hover:bg-red-50 disabled:opacity-50"
                                  >
                                    Bekor qilish
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {monitoringSubTab === 'audit' && (
            <div className="divide-y divide-slate-100 max-h-[560px] overflow-y-auto">
              {auditLogs.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">Tarix bo‘sh.</p>
              ) : (
                auditLogs
                  .filter((log) =>
                    `${log.action} ${log.actorName} ${log.details}`
                      .toLowerCase()
                      .includes(monitoringSearch.toLowerCase())
                  )
                  .map((log) => (
                    <div key={log.id} className="py-3 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">{log.action}</span>
                        <span className="text-xs text-slate-500">
                          {log.actorName} ({log.actorRole})
                        </span>
                      </div>
                      <p className="text-slate-700 text-xs mt-1">{log.details}</p>
                    </div>
                  ))
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB: TADBIRLAR VA MUSOBAQALAR */}
      {activeTab === 'events' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Tadbirlar va musobaqalar</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                O‘quvchilar kabinetida ko‘rinadigan tadbirlarni yaratish, limit belgilash va qatnashchilarni ko‘rish
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateEventModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#081121] text-white text-xs font-semibold hover:bg-blue-900 shrink-0 self-start sm:self-center"
            >
              <Plus className="w-4 h-4" />
              Yangi tadbir qo‘shish
            </button>
          </div>

          {events.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
              <Sparkles className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-600">Hozircha tadbirlar kiritilmagan.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {events.map((ev) => {
                const regsCount = eventRegistrations.filter((r) => r.eventId === ev.id).length;
                return (
                  <div
                    key={ev.id}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[16/9] bg-slate-100 relative overflow-hidden">
                        <img
                          src={ev.imageUrl || campusFallbackImg}
                          alt={ev.title}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            if (e.currentTarget.src !== campusFallbackImg) {
                              e.currentTarget.src = campusFallbackImg;
                            }
                          }}
                          className="w-full h-full object-cover"
                        />
                        <span
                          className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold ${
                            ev.isPublished
                              ? 'bg-emerald-700 text-white'
                              : 'bg-slate-800/85 text-slate-100'
                          }`}
                        >
                          {ev.isPublished ? 'E’lon qilingan' : 'Qoralama'}
                        </span>
                      </div>

                      <div className="p-4 space-y-2">
                        <h3 className="text-base font-bold text-slate-900 line-clamp-2">{ev.title}</h3>
                        <p className="font-mono-num text-xs text-slate-600">
                          {ev.date} · {ev.time} · {ev.location}
                        </p>
                        <p className="text-xs text-slate-600 line-clamp-2">{ev.description}</p>
                        <div className="pt-2 flex flex-wrap items-center gap-3 text-xs text-slate-700 font-mono-num">
                          <span>
                            Qatnashchilar: <strong>{ev.registeredCount} / {ev.totalCapacity}</strong>
                          </span>
                          <span>
                            Sinf limiti: <strong>{ev.perClassLimit} nafar</strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setParticipantsEvent(ev)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-100"
                      >
                        <UsersRound className="w-3.5 h-3.5 text-blue-700" />
                        Ro‘yxat ({regsCount})
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditEventModal(ev)}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200"
                          aria-label="Tahrirlash"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleDeleteEvent(ev)}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-50"
                          aria-label="O'chirish"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: KUNLIK DAVOMAT NAZORATI */}
      {activeTab === 'attendance' && (
        <div className="space-y-5">
          {auth.currentUser && !emailVerifiedState && auth.currentUser.email && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-amber-950 space-y-0.5">
                <p className="font-bold">
                  Administrator emailingiz ({auth.currentUser.email}) tasdiqlanmagan (emailVerified: false)
                </p>
                <p className="text-amber-800">
                  Firebase xavfsizlik qoidalariga muvofiq barcha ma’muriy amallar muammosiz ishlashi uchun emailingizni tasdiqlang.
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
                      notifyBanner(
                        'success',
                        `Tasdiqlash havolasi ${auth.currentUser?.email} manziliga yuborildi.`
                      );
                    } catch (err) {
                      notifyBanner(
                        'error',
                        formatFirestoreErrorUz(err, 'Tasdiqlash xatini yuborishda xatolik.')
                      );
                    } finally {
                      setEmailVerifyBusy(false);
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#081121] text-white text-xs font-semibold hover:bg-blue-900 disabled:opacity-50 inline-flex items-center gap-1.5"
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
                        notifyBanner('success', 'Email muvaffaqiyatli tasdiqlandi.');
                      } else {
                        notifyBanner(
                          'error',
                          'Email hali tasdiqlanmagan. Pochtangizdagi havolani bosing.'
                        );
                      }
                    } catch (err) {
                      notifyBanner(
                        'error',
                        formatFirestoreErrorUz(err, 'Holatni tekshirishda xatolik.')
                      );
                    } finally {
                      setEmailVerifyBusy(false);
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg border border-amber-400 bg-white text-amber-950 text-xs font-semibold hover:bg-amber-100 disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${emailVerifyBusy ? 'animate-spin' : ''}`} />
                  Qayta tekshirish
                </button>
              </div>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Maktab kunlik davomati nazorati</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kunlik davomat sinf rahbarlari tomonidan olinadi; administrator barcha sinflar davomatini ko‘rishi va tahrirlashi mumkin
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={attClassStudents.length === 0}
                  onClick={() => handleExportAdminAttendance('csv')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-300 bg-emerald-50 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Excel (CSV)
                </button>
                <button
                  type="button"
                  disabled={attClassStudents.length === 0}
                  onClick={() => handleExportAdminAttendance('pdf')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0A1E3D] hover:bg-slate-50 disabled:opacity-50"
                >
                  <Printer className="w-3.5 h-3.5" />
                  PDF yuklab olish
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next: Record<string, { status: AttendanceStatus | null; note: string }> = {};
                    for (const s of attClassStudents) {
                      next[s.uid] = { status: 'present', note: attDraft[s.uid]?.note || '' };
                    }
                    setAttDraft(next);
                    setAttWarningMsg(null);
                  }}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Barchasini «Keldi» belgilash
                </button>
                <button
                  type="button"
                  disabled={submitting || attClassStudents.length === 0}
                  onClick={handleRequestAdminAttendance}
                  className="px-4 py-2 rounded-lg bg-[#081121] text-white text-xs font-semibold hover:bg-blue-900 disabled:opacity-50"
                >
                  {submitting ? 'Saqlanmoqda...' : 'Davomatni saqlash'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Sinf</label>
                <select
                  value={attClassId}
                  onChange={(e) => setAttClassId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.homeroomTeacherName ? `— Sinf rahbari: ${c.homeroomTeacherName}` : ''}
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
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
                />
              </div>
            </div>

            {/* Status indicators & counters */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs">
              <div className="flex flex-wrap items-center gap-3 font-semibold">
                <span className="text-slate-700">Jami: {attSummary.total}</span>
                <span className="text-emerald-700">Keldi: {attSummary.present}</span>
                <span className="text-red-600">Kelmadi: {attSummary.absent}</span>
                <span className="text-amber-700">Sababli: {attSummary.excused}</span>
                {attSummary.unmarked > 0 && (
                  <span className="text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
                    Belgilanmagan: {attSummary.unmarked}
                  </span>
                )}
              </div>
              <div className="text-xs font-semibold">
                {attExistingSavedCount > 0 ? (
                  <span className="text-emerald-700">
                    ✓ {attDate} sanasi uchun kunlik davomat saqlangan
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
              <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl text-sm text-slate-500">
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
                        <th className="py-2.5 pr-4">Holat</th>
                        <th className="py-2.5">Sabab / Izoh</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {attClassStudents.map((s, idx) => {
                        const current = attDraft[s.uid] || { status: null, note: '' };
                        const isUnmarked = !current.status;
                        return (
                          <tr
                            key={s.uid}
                            className={
                              isUnmarked && attWarningMsg ? 'bg-amber-50/70' : 'hover:bg-slate-50'
                            }
                          >
                            <td className="py-2.5 pr-4 font-mono-num text-slate-500">
                              {s.orderNumber ?? idx + 1}
                            </td>
                            <td className="py-2.5 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                              {s.lastName} {s.firstName}
                              {isUnmarked && (
                                <span className="ml-2 text-[11px] font-medium text-amber-700">
                                  (belgilanmagan)
                                </span>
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
                                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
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
                                placeholder="Izoh (ixtiyoriy)..."
                                className="w-full min-w-[180px] px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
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
                    {attDate} sanasi uchun {attActiveClass?.name} sinfining bitta umumiy kunlik davomati saqlanadi.
                  </p>
                  <button
                    type="button"
                    disabled={submitting || attClassStudents.length === 0}
                    onClick={handleRequestAdminAttendance}
                    className="px-5 py-2.5 rounded-lg bg-[#081121] text-white text-xs font-semibold hover:bg-blue-900 disabled:opacity-50 self-end sm:self-auto"
                  >
                    {submitting ? 'Saqlanmoqda...' : 'Davomatni saqlash'}
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Sinflar kesimida kunlik davomat & O'zgarishlar tarixi */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3">
              <h3 className="text-base font-bold text-slate-900">
                Barcha sinflar kunlik davomati ({dailyAttendanceSummary.length})
              </h3>
              {dailyAttendanceSummary.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  Hozircha kunlik davomat yozuvlari yo‘q.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                  {dailyAttendanceSummary.slice(0, 40).map((g) => (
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
                          <span className="text-amber-700 font-semibold">{g.excused}</span> · Mas’ul: {g.recordedByName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAttClassId(g.classId);
                          setAttDate(g.date);
                        }}
                        className="px-3 py-1 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 shrink-0"
                      >
                        Ochish
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3">
              <h3 className="text-base font-bold text-slate-900">
                Davomat o‘zgarishlari tarixi ({attendanceAuditLogs.length})
              </h3>
              {attendanceAuditLogs.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  O‘zgarishlar tarixi hali mavjud emas.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                  {attendanceAuditLogs.slice(0, 40).map((log) => (
                    <div key={log.id} className="py-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">{log.action}</span>
                        <span className="text-slate-500">
                          {log.actorName} ({log.actorRole === 'admin' ? 'Administrator' : 'Sinf rahbari'})
                        </span>
                      </div>
                      <p className="text-slate-600 mt-0.5 leading-relaxed">{log.details}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <h3 className="text-base font-bold text-slate-900 mb-3">
              Oxirgi o‘quvchi davomat yozuvlari ({attendanceRecords.length} ta)
            </h3>
            {attendanceRecords.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">Hozircha davomat yozuvlari yo‘q.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-2.5 pr-4">Sana</th>
                      <th className="py-2.5 pr-4">Sinf</th>
                      <th className="py-2.5 pr-4">O‘quvchi</th>
                      <th className="py-2.5 pr-4">Holat</th>
                      <th className="py-2.5 pr-4">Mas’ul</th>
                      <th className="py-2.5">Izoh</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {attendanceRecords.slice(0, 50).map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-4 font-mono-num text-xs text-slate-600 whitespace-nowrap">
                          {r.date}
                          {r.lessonOrder ? ` · ${r.lessonOrder}-dars` : ''}
                        </td>
                        <td className="py-2.5 pr-4 font-semibold text-slate-800">{r.className}</td>
                        <td className="py-2.5 pr-4 text-slate-900">{r.studentName}</td>
                        <td className="py-2.5 pr-4">
                          <span
                            className={`text-xs font-bold ${
                              r.status === 'present'
                                ? 'text-emerald-700'
                                : r.status === 'absent'
                                  ? 'text-red-600'
                                  : 'text-amber-700'
                            }`}
                          >
                            {r.status === 'present'
                              ? 'Keldi'
                              : r.status === 'absent'
                                ? 'Kelmadi'
                                : 'Sababli'}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 text-xs text-slate-600">{r.recordedByName}</td>
                        <td className="py-2.5 text-xs text-slate-500 max-w-xs truncate">{r.note || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-[#F2BA1D]" />
                Ota-onalardan kelgan ma’lumotnomalar ({parentExcuses.length})
              </h3>
              {pendingExcusesCount > 0 && (
                <span className="text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-lg">
                  {pendingExcusesCount} ta yangi ariza
                </span>
              )}
            </div>
            {parentExcuses.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                Hozircha ota-onalardan dars qoldirish ma’lumotnomalari yuborilmagan.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {parentExcuses.slice(0, 30).map((req) => (
                  <div
                    key={req.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <p className="font-bold text-slate-900">
                        {req.studentName} ({req.className}) ·{' '}
                        <span className="font-mono-num text-slate-600">
                          {req.dateFrom}
                          {req.dateTo && req.dateTo !== req.dateFrom ? ` — ${req.dateTo}` : ''}
                        </span>{' '}
                        · <span className="text-[#C69214]">{req.reasonCategory}</span>
                      </p>
                      <p className="text-slate-700">{req.reasonText}</p>
                      <p className="text-slate-500">Ota-ona: {req.parentName}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {req.status === 'pending' ? (
                        <>
                          <button
                            type="button"
                            disabled={excuseBusyId === req.id}
                            onClick={() => handleAdminResolveExcuse(req, 'approved')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-semibold hover:bg-emerald-600 disabled:opacity-50"
                          >
                            Tasdiqlash (Sababli)
                          </button>
                          <button
                            type="button"
                            disabled={excuseBusyId === req.id}
                            onClick={() => handleAdminResolveExcuse(req, 'rejected')}
                            className="px-3 py-1.5 rounded-lg border border-red-300 text-red-700 font-semibold hover:bg-red-50 disabled:opacity-50"
                          >
                            Rad etish
                          </button>
                        </>
                      ) : (
                        <span
                          className={`font-bold ${
                            req.status === 'approved' ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {req.status === 'approved' ? 'Tasdiqlangan' : 'Rad etilgan'}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: MAKTAB YANGILIKLARI */}
      {activeTab === 'news' && (
        <div className="space-y-5">
          {/* Official Telegram channel sync & achievement pinning panel */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Send className="w-4 h-4 text-[#071329]" />
                  Telegram kanali ({TELEGRAM_CHANNEL_HANDLE}) vitrinasi
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Bosh sahifa va «Yangiliklar» bo‘limidagi jonli Telegram postlarini sinxronlang hamda «Maktab faxri» yutuqlari uchun kerakli postlarni belgilang.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={tgLoading}
                  onClick={() => loadAdminTelegramFeed(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50 min-h-[40px]"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${tgLoading ? 'animate-spin' : ''}`} />
                  Qayta yuklash
                </button>
                <button
                  type="button"
                  disabled={tgSyncBusy || tgLoading}
                  onClick={handleAdminSyncTelegramPosts}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#071329] text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 min-h-[40px]"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#F5B916]" />
                  {tgSyncBusy ? 'Saqlanmoqda...' : 'Firestorega saqlash'}
                </button>
                <a
                  href={TELEGRAM_CHANNEL_URL}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-slate-50 text-slate-700 text-xs font-semibold hover:bg-slate-100 min-h-[40px]"
                >
                  Kanalni ochish
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {tgStatusMsg && (
              <div
                className={`px-3.5 py-2.5 rounded-lg text-xs font-medium border ${
                  tgStatusMsg.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                {tgStatusMsg.text}
              </div>
            )}

            {tgLoading && tgPosts.length === 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {[0, 1, 2].map((skeletonIdx) => (
                  <div
                    key={skeletonIdx}
                    className="border border-slate-200 rounded-xl p-4 space-y-2 animate-pulse"
                  >
                    <div className="h-28 rounded-lg bg-slate-100" />
                    <div className="h-3 w-24 rounded bg-slate-200" />
                    <div className="h-4 w-full rounded bg-slate-200" />
                  </div>
                ))}
              </div>
            ) : tgPosts.length === 0 ? (
              <p className="text-xs text-slate-500">
                Telegram postlari hali yuklanmadi — «Qayta yuklash» tugmasini bosing.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {tgPosts.slice(0, 12).map((post) => {
                  const isHighlighted = Boolean(post.manualAchievement || post.isAchievement);
                  return (
                    <div
                      key={post.id}
                      className="border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between gap-3 bg-slate-50/40"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start gap-3">
                          {post.images?.[0] ? (
                            <img
                              src={post.images[0]}
                              alt={`Telegram post #${post.id}`}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="w-16 h-16 rounded-lg object-cover shrink-0 border border-slate-200 bg-slate-100"
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-lg shrink-0 border border-slate-200 bg-slate-100 flex items-center justify-center text-slate-400">
                              <Newspaper className="w-5 h-5" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                              <span className="font-mono-num">
                                #{post.id} · {formatLocalizedNewsDate(post.datetime, 'uz')}
                              </span>
                              {post.manualAchievement ? (
                                <span className="text-amber-700 font-semibold">Tanlangan yutuq</span>
                              ) : post.isAchievement ? (
                                <span className="text-emerald-700 font-semibold">Avto-yutuq</span>
                              ) : null}
                            </div>
                            <p className="text-xs text-slate-800 line-clamp-3 leading-relaxed">
                              {post.text || 'Matnsiz media xabar'}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
                        <button
                          type="button"
                          disabled={tgPinBusyId === post.id}
                          onClick={() => handleAdminToggleTelegramAchievement(post)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 ${
                            post.manualAchievement
                              ? 'bg-[#F5B916] text-[#071329] hover:bg-amber-400'
                              : isHighlighted
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                              : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          <Award className="w-3.5 h-3.5" />
                          {tgPinBusyId === post.id
                            ? 'Saqlanmoqda...'
                            : post.manualAchievement
                            ? 'Yutuqdan olish'
                            : 'Yutuqqa belgilash'}
                        </button>
                        <a
                          href={post.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
                        >
                          Telegram
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Maktab yangiliklari</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                O‘quvchi kabineti bosh sahifasida va «Maktab yangiliklari» bo‘limida chiqadigan e’lonlar
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateNewsModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#081121] text-white text-xs font-semibold hover:bg-blue-900 shrink-0 self-start sm:self-center"
            >
              <Plus className="w-4 h-4" />
              Yangilik qo‘shish
            </button>
          </div>

          {schoolNews.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
              <Newspaper className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-600">Hozircha maktab yangiliklari qo‘shilmagan.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {schoolNews.map((item) => (
                <div
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/9] bg-slate-100 relative overflow-hidden">
                      <img
                        src={item.imageUrl || campusFallbackImg}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          if (e.currentTarget.src !== campusFallbackImg) {
                            e.currentTarget.src = campusFallbackImg;
                          }
                        }}
                        className="w-full h-full object-cover"
                      />
                      <span
                        className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold ${
                          item.isPublished
                            ? 'bg-emerald-700 text-white'
                            : 'bg-slate-800/85 text-slate-100'
                        }`}
                      >
                        {item.isPublished ? 'Nashr etilgan' : 'Qoralama'}
                      </span>
                    </div>
                    <div className="p-4 space-y-2">
                      <p className="text-xs text-slate-500 font-mono-num">
                        {item.category} · {item.publishedDate}
                      </p>
                      <h3 className="text-base font-bold text-slate-900 line-clamp-2">{item.title}</h3>
                      <p className="text-xs text-slate-600 line-clamp-3">{item.summary || item.content}</p>
                    </div>
                  </div>
                  <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between">
                    <span className="text-[11px] text-slate-500 truncate">{item.authorName}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditNewsModal(item)}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200"
                        aria-label="Tahrirlash"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleDeleteNews(item)}
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-50"
                        aria-label="O'chirish"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: E-KUTUBXONA (ADMIN PDF LIBRARY) */}
      {activeTab === 'library' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#0A1E3D] flex items-center gap-2">
                <Library className="w-5 h-5 text-[#C69214]" />
                E-Kutubxona boshqaruvi (PDF)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                O‘quvchilar kabinetidagi elektron kutubxona uchun faqat PDF formatidagi darsliklar, badiiy asarlar va olimpiada to‘plamlarini qo‘shing va tahrirlang.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateBookModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0A1E3D] text-[#F2BA1D] text-xs font-extrabold hover:bg-[#122e5c] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              <Plus className="w-4 h-4" />
              PDF kitob qo‘shish
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-slate-500">Jami PDF kitoblar</p>
              <p className="font-mono-num text-2xl font-bold text-[#0A1E3D] mt-1">
                {libraryBooks.length}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-slate-500">O‘quvchilarga ko‘rinadigan</p>
              <p className="font-mono-num text-2xl font-bold text-emerald-700 mt-1">
                {libraryBooks.filter((b) => b.isPublished !== false).length}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-slate-500">Yuklangan PDF fayllar</p>
              <p className="font-mono-num text-2xl font-bold text-[#0A1E3D] mt-1">
                {
                  libraryBooks.filter(
                    (b) => b.sourceType === 'upload' || (b.pdfUrl || '').startsWith('data:application/pdf')
                  ).length
                }
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-slate-500">O‘quvchilar o‘qishlari</p>
              <p className="font-mono-num text-2xl font-bold text-[#C69214] mt-1">
                {libraryReads.length}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={libSearch}
                onChange={(e) => setLibSearch(e.target.value)}
                placeholder="Kitob nomi, muallif, fan yoki sinf bo‘yicha izlash..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'Barchasi' },
                  { id: 'textbook', label: 'Darsliklar' },
                  { id: 'fiction', label: 'Badiiy adabiyot' },
                  { id: 'olympiad', label: 'Olimpiada' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setLibCategoryFilter(cat.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                    libCategoryFilter === cat.id
                      ? 'bg-[#0A1E3D] text-[#F2BA1D]'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {filteredLibraryBooks.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
              <FileText className="w-9 h-9 text-slate-300 mx-auto mb-2.5" />
              <p className="text-sm font-semibold text-slate-700">
                Tanlangan filtr bo‘yicha PDF kitob topilmadi.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Yangi kitob qo‘shish uchun «PDF kitob qo‘shish» tugmasini bosing.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredLibraryBooks.map((book) => {
                const isUploadedPdf =
                  book.sourceType === 'upload' || (book.pdfUrl || '').startsWith('data:application/pdf');
                const isPublished = book.isPublished !== false;
                const readCount = libraryReadCountByBook.get(book.id) || 0;
                const categoryLabel =
                  book.category === 'textbook'
                    ? 'Darslik'
                    : book.category === 'olympiad'
                      ? 'Olimpiada'
                      : 'Badiiy';

                return (
                  <div
                    key={book.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold px-2.5 py-1 rounded-lg bg-[#0A1E3D]/5 text-[#0A1E3D] truncate">
                          {categoryLabel} · {book.subject} · {book.gradeLabel}
                        </span>
                        <span
                          className={`font-bold px-2 py-0.5 rounded-md whitespace-nowrap shrink-0 ${
                            isPublished
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {isPublished ? 'Nashrda' : 'Yashirin'}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-[#0A1E3D] leading-snug line-clamp-2">
                        {book.title}
                      </h3>

                      <p className="text-xs text-slate-500 font-medium">
                        {book.author} · <span className="font-mono-num">{book.pagesCount} bet</span>
                      </p>

                      <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                        {book.description}
                      </p>

                      <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#0A1E3D]">
                          <FileText className="w-3.5 h-3.5 text-[#C69214]" />
                          {isUploadedPdf
                            ? `PDF fayl${book.fileSizeKb ? ` (${book.fileSizeKb} KB)` : ''}`
                            : 'PDF havola (URL)'}
                        </span>
                        <span className="font-mono-num font-semibold text-slate-600">
                          Mavjud: {Math.max(0, (book.totalCopies ?? 5) - (book.reservedCount ?? 0))}/{book.totalCopies ?? 5} · {readCount} o‘qish
                        </span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewingBook(book)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0A1E3D]/5 hover:bg-[#0A1E3D]/10 text-[#0A1E3D] text-xs font-bold whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        PDF ko‘rish
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleToggleBookPublish(book)}
                          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                          title={isPublished ? 'O‘quvchilardan yashirish' : 'Nashr etish'}
                          aria-label={isPublished ? 'Yashirish' : 'Nashr etish'}
                        >
                          {isPublished ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditBookModal(book)}
                          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                          title="Tahrirlash"
                          aria-label="Tahrirlash"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => setConfirmDeleteBook(book)}
                          className="p-2 rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-50"
                          title="O‘chirish"
                          aria-label="O‘chirish"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ACTIVE PHYSICAL LIBRARY RESERVATIONS */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#0A1E3D]">
                  Maktab kutubxonasidagi faol bronlar (Band qilingan nusxalar)
                </h3>
                <p className="text-xs text-slate-500">
                  O‘quvchi kitobni kutubxonaga qaytarganda «Qaytarildi» tugmasini bosing — mavjud nusxalar soni avtomatik tiklanadi.
                </p>
              </div>
              <span className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-lg bg-[#0A1E3D]/5 text-[#0A1E3D] shrink-0">
                {libraryReservations.filter((r) => r.status === 'reserved').length} ta faol bron
              </span>
            </div>
            {libraryReservations.filter((r) => r.status === 'reserved').length === 0 ? (
              <p className="text-xs text-slate-500 py-3">
                Hozircha kutubxonadan band qilingan kitoblar yo‘q.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {libraryReservations
                  .filter((r) => r.status === 'reserved')
                  .map((res) => (
                    <div
                      key={res.id}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#0A1E3D]">{res.bookTitle}</p>
                        <p className="text-slate-600">
                          O‘quvchi: <strong>{res.studentName}</strong> ({res.className})
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={resolvingResId === res.id}
                          onClick={() => handleResolveReservation(res, 'returned')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-semibold hover:bg-emerald-600 disabled:opacity-50 whitespace-nowrap"
                        >
                          Qaytarildi
                        </button>
                        <button
                          type="button"
                          disabled={resolvingResId === res.id}
                          onClick={() => handleResolveReservation(res, 'cancelled')}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
                        >
                          Bekor qilish
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: SINF HAYOTI LENTASI (CLASS STORIES) */}
      {activeTab === 'stories' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#0A1E3D] flex items-center gap-2">
                <Camera className="w-5 h-5 text-[#C69214]" />
                «Sinf hayoti» lentasi — Yangi post joylash
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Maktab yoki aniq sinf hayotidan qisqa xabar, tadbir surati va yutuqlarni o‘quvchilar va ota-onalar lentasiga joylang.
              </p>
            </div>

            <form onSubmit={handlePublishClassStory} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kimlar uchun (Sinf)
                  </label>
                  <select
                    value={storyClassId}
                    onChange={(e) => setStoryClassId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white text-slate-900"
                  >
                    <option value="all">Barcha sinflar (Umumiy maktab)</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kategoriya</label>
                  <select
                    value={storyCategory}
                    onChange={(e) => setStoryCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white text-slate-900"
                  >
                    <option value="Sinf hayoti">Sinf hayoti</option>
                    <option value="Tadbir">Tadbir</option>
                    <option value="Yutuq">Yutuq</option>
                    <option value="E’lon">E’lon</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sarlavha</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={180}
                    value={storyTitle}
                    onChange={(e) => setStoryTitle(e.target.value)}
                    placeholder="Masalan: Matematika olimpiadasi g‘oliblari"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hikoya / Xabar matni
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={3}
                  maxLength={2000}
                  value={storyContent}
                  onChange={(e) => setStoryContent(e.target.value)}
                  placeholder="Sinf yoki maktab hayotidagi muhim voqea haqida yozing..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">
                    <ImagePlus className="w-4 h-4 text-[#C69214]" />
                    {storyImageBusy ? 'Rasm yuklanmoqda...' : 'Surat biriktirish (ixtiyoriy)'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleStoryImageUpload}
                      disabled={storyImageBusy}
                    />
                  </label>
                  {storyImageUrl && (
                    <div className="flex items-center gap-2">
                      <img
                        src={storyImageUrl}
                        alt="Preview"
                        className="w-12 h-12 rounded-lg object-cover border border-slate-200"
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
                  disabled={submitting || storyImageBusy}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A1E3D] hover:bg-[#122e5c] text-[#F2BA1D] text-xs font-extrabold disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Joylash...' : 'Lentaga joylash'}
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-bold text-[#0A1E3D]">
              E’lon qilingan postlar ({classStories.length})
            </h3>
            {classStories.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Hozircha «Sinf hayoti» lentasida postlar mavjud emas.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {classStories.map((story) => (
                  <div
                    key={story.id}
                    className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50/40 flex flex-col justify-between"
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
                        </div>
                        <h4 className="font-bold text-sm text-slate-900">{story.title}</h4>
                        <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                          {story.content}
                        </p>
                      </div>
                    </div>
                    <div className="px-4 py-3 border-t border-slate-200 bg-white flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-3 text-slate-600 font-mono-num">
                        <span className="inline-flex items-center gap-1 font-bold text-rose-600">
                          <Heart className="w-3.5 h-3.5" /> {story.heartCount || 0}
                        </span>
                        <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                          👏 {story.clapCount || 0}
                        </span>
                        <span className="text-[11px] text-slate-400 truncate max-w-[110px]">
                          {story.authorName}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleDeleteClassStory(story)}
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-50"
                        title="Postni o‘chirish"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: IDUM COIN DO‘KONI BOSHQARUVI */}
      {activeTab === 'store' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#0A1E3D] flex items-center gap-2">
                <Store className="w-5 h-5 text-[#C69214]" />
                IDUM Coin Do‘koni boshqaruvi
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Sovg‘alar katalogini (narx, zaxira soni, rasm) boshqaring va o‘quvchilarning buyurtmalarini tasdiqlang.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateRewardModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0A1E3D] text-[#F2BA1D] text-xs font-extrabold hover:bg-[#122e5c] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              <Plus className="w-4 h-4" />
              Yangi sovg‘a qo‘shish
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-slate-500">Do‘kondagi sovg‘alar</p>
              <p className="font-mono-num text-2xl font-bold text-[#0A1E3D] mt-1">
                {rewardItems.length}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-slate-500">Faol sovg‘alar</p>
              <p className="font-mono-num text-2xl font-bold text-emerald-700 mt-1">
                {rewardItems.filter((i) => i.isActive !== false).length}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-slate-500">Kutilayotgan buyurtmalar</p>
              <p className="font-mono-num text-2xl font-bold text-amber-700 mt-1">
                {pendingRewardsCount}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-slate-500">Topshirilgan sovg‘alar</p>
              <p className="font-mono-num text-2xl font-bold text-[#C69214] mt-1">
                {rewardRedemptions.filter((r) => r.status === 'fulfilled').length}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-bold text-[#0A1E3D] flex items-center gap-2">
              <Coins className="w-4 h-4 text-[#C69214]" />
              Sovg‘alar katalogi ({rewardItems.length})
            </h3>
            {rewardItems.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Do‘konda hozircha sovg‘alar yo‘q. Yuqoridagi tugma orqali sovg‘a qo‘shing.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {rewardItems.map((item) => {
                  const stockVal = typeof item.stock === 'number' ? item.stock : 0;
                  const active = item.isActive !== false;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                        active ? 'border-slate-200 bg-white' : 'border-slate-200 bg-slate-50 opacity-75'
                      }`}
                    >
                      <div className="space-y-2.5">
                        {item.imageUrl && (
                          <div className="aspect-[16/9] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold px-2 py-0.5 rounded bg-[#0A1E3D] text-[#F2BA1D]">
                            {item.category === 'book'
                              ? 'Kitob / Darslik'
                              : item.category === 'pass'
                                ? 'Imtiyoz / Sertifikat'
                                : item.category === 'certificate'
                                  ? 'Faxriy yorliq'
                                  : 'Esdalik sovg‘a'}
                          </span>
                          <span
                            className={`font-bold px-2 py-0.5 rounded font-mono-num ${
                              stockVal > 0
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-red-50 text-red-700 border border-red-200'
                            }`}
                          >
                            Zaxira: {stockVal} dona
                          </span>
                        </div>
                        <h4 className="font-bold text-sm text-slate-900">{item.title}</h4>
                        <p className="text-xs text-slate-600 line-clamp-2">{item.description}</p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <span className="font-mono-num text-sm font-extrabold text-[#C69214]">
                          {item.costCoins} Coin
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleToggleRewardActive(item)}
                            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                            title={active ? 'Do‘kondan yashirish' : 'Faollashtirish'}
                          >
                            {active ? <Eye className="w-4 h-4 text-emerald-700" /> : <EyeOff className="w-4 h-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditRewardModal(item)}
                            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                            title="Tahrirlash"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteReward(item)}
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                            title="O‘chirish"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#0A1E3D] flex items-center gap-2">
                <Gift className="w-4 h-4 text-[#C69214]" />
                O‘quvchilar buyurtmalari ({rewardRedemptions.length})
              </h3>
              {pendingRewardsCount > 0 && (
                <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800">
                  {pendingRewardsCount} ta kutilmoqda
                </span>
              )}
            </div>

            {rewardRedemptions.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Hozircha o‘quvchilardan sovg‘a buyurtmalari kelib tushmagan.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-3 pr-4">O‘quvchi</th>
                      <th className="py-3 pr-4">Sinf</th>
                      <th className="py-3 pr-4">Sovg‘a</th>
                      <th className="py-3 pr-4">Narxi</th>
                      <th className="py-3 pr-4">Holat</th>
                      <th className="py-3 text-right">Amal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rewardRedemptions.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50">
                        <td className="py-3 pr-4 font-semibold text-slate-900">{r.studentName}</td>
                        <td className="py-3 pr-4 text-slate-700">{r.className}</td>
                        <td className="py-3 pr-4 text-slate-800">{r.rewardTitle}</td>
                        <td className="py-3 pr-4 font-mono-num font-bold text-[#C69214]">
                          {r.costCoins} Coin
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                              r.status === 'fulfilled'
                                ? 'bg-emerald-50 text-emerald-700'
                                : r.status === 'cancelled'
                                  ? 'bg-red-50 text-red-700'
                                  : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {r.status === 'fulfilled'
                              ? 'Topshirildi'
                              : r.status === 'cancelled'
                                ? 'Bekor qilindi'
                                : 'Kutilmoqda'}
                          </span>
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          {r.status === 'pending' ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={rewardBusyId === r.id}
                                onClick={() => handleUpdateRewardStatus(r, 'fulfilled')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-600 disabled:opacity-50"
                              >
                                <Gift className="w-3.5 h-3.5" />
                                Topshirildi
                              </button>
                              <button
                                type="button"
                                disabled={rewardBusyId === r.id}
                                onClick={() => handleUpdateRewardStatus(r, 'cancelled')}
                                className="px-3 py-1.5 rounded-lg border border-red-300 text-red-700 text-xs font-semibold hover:bg-red-50 disabled:opacity-50"
                              >
                                Bekor qilish
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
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

      {/* TAB 6: SOZLAMALAR */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-1">Maktab platformasi sozlamalari</h2>
            <p className="text-xs text-slate-500 mb-5">
              O‘quv yili va intizomiy ogohlantirish chegaralarini boshqarish
            </p>
            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Maktab nomi</label>
                <input
                  type="text"
                  required
                  value={settingSchoolName}
                  onChange={(e) => setSettingSchoolName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">O‘quv yili</label>
                  <input
                    type="text"
                    required
                    value={settingYear}
                    onChange={(e) => setSettingYear(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Qizil belgi chegarasi
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    required
                    value={settingRedFlags}
                    onChange={(e) => setSettingRedFlags(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ketma-ket 0 ball chegarasi
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    required
                    value={settingZeroStreak}
                    onChange={(e) => setSettingZeroStreak(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 font-mono-num"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-lg bg-[#081121] text-white text-sm font-semibold hover:bg-blue-900 disabled:opacity-50"
              >
                {submitting ? 'Saqlanmoqda...' : 'Sozlamalarni saqlash'}
              </button>
            </form>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 h-fit">
            <h3 className="text-base font-bold text-slate-900">Administrator profili</h3>
            <div className="text-xs space-y-2 text-slate-600 pt-2 border-t border-slate-100">
              <p>
                F.I.O.: <strong className="text-slate-900">{profile.firstName} {profile.lastName}</strong>
              </p>
              <p>
                Email / Login: <strong className="text-slate-900">{profile.email}</strong>
              </p>
              <p>
                Rol: <strong className="text-blue-800">Administrator (To‘liq huquq)</strong>
              </p>
            </div>
          </div>

          <div className="lg:col-span-3 bg-white border border-red-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
                  <RotateCcw className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Baholar tizimini to‘liq qayta boshlash (Tozalash)
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 max-w-2xl">
                    Barcha sinf va fanlardagi dars baholarini (0–5 ball), baholar tarixini hamda 3 ta ketma-ket 0 ball
                    sababli yaratilgan avtomatik ogohlantirishlarni tozalaydi. O‘chirishdan oldin mavjud baholarning
                    JSON zaxira nusxasi avtomatik yuklab olinadi.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleDownloadGradesBackupOnly}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  Zaxira nusxasini yuklab olish
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={openResetGradesModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50"
                >
                  <RotateCcw className="w-4 h-4" />
                  Baholar tizimini qayta boshlash
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-xs font-semibold text-slate-500">Bazadagi jami baholar (0–5)</p>
                <p className="font-mono-num text-xl font-bold text-slate-900 mt-1">{grades.length} ta</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-xs font-semibold text-slate-500">Ketma-ket 0 ball ogohlantirishlari</p>
                <p className="font-mono-num text-xl font-bold text-slate-900 mt-1">{zeroStreakAlertsCount} ta</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-xs font-semibold text-slate-500">Faol 0-ball hisoblagichli o‘quvchilar</p>
                <p className="font-mono-num text-xl font-bold text-slate-900 mt-1">
                  {studentsWithZeroStreakCount} nafar
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-4 text-xs text-emerald-950">
              <p className="font-bold mb-1">Saqlanib qoladigan ma’lumotlar (o‘zgartirilmaydi):</p>
              <p className="text-emerald-900 leading-relaxed">
                O‘quvchilar ro‘yxati va profillari, o‘qituvchilar ro‘yxati va profillari, sinflar va biriktirilgan
                o‘quvchilar, dars jadvali va fanlar, login va parollar, qizil ogohlantirish belgilari va ularning
                tarixi, shuningdek administrator sozlamalari to‘liq saqlanib qoladi.
              </p>
            </div>

            {lastGradesResetResult && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-slate-900">
                    Oxirgi tozalash yakunlandi ({lastGradesResetResult.deletedGradesCount} ta baho,{' '}
                    {lastGradesResetResult.deletedZeroStreakAlertsCount} ta 0-ball ogohlantirishi,{' '}
                    {lastGradesResetResult.resetStudentStreakCount} nafar o‘quvchi hisoblagichi nollandi)
                  </p>
                  <p className="text-slate-600 mt-0.5">
                    Zaxira fayli: <strong className="text-slate-900">{lastGradesResetResult.backupFileName}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(lastGradesResetResult.backupFileName, lastGradesResetResult.backupJson)
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold hover:bg-slate-100 shrink-0 self-start sm:self-center"
                >
                  <Download className="w-3.5 h-3.5" />
                  Zaxirani qayta yuklash
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: PROFILIM */}
      {activeTab === 'profile' && (
        <ProfilePanel
          currentUserAccount={profile}
          viewProfile={toOwnViewableProfile(profile)}
          isOwnProfile={true}
        />
      )}

      {/* CASE VERIFICATION / FORWARD TO INSPECTOR MODAL */}
      {reviewingCase && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-blue-700" />
                {caseDecisionMode === 'forward'
                  ? 'Tasdiqlash va inspektorga yuborish'
                  : 'Holatni maktab ichida hal qilish'}
              </h3>
              <button type="button" onClick={() => setReviewingCase(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 text-xs space-y-1 mb-4">
              <p className="font-bold text-slate-900">
                {reviewingCase.studentName} ({reviewingCase.className}) — {reviewingCase.redFlagCount} ta qizil belgi
              </p>
              <p className="text-slate-700">Sabab: {reviewingCase.triggerReason}</p>
            </div>

            <form onSubmit={handleReviewCaseSubmit} className="space-y-4">
              {caseDecisionMode === 'forward' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Profilaktika inspektorini tanlang
                  </label>
                  {activeInspectors.length === 0 ? (
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                      Avval «Foydalanuvchilar → Profilaktika inspektorlari» bo‘limidan faol inspektor qo‘shing.
                    </div>
                  ) : (
                    <select
                      required
                      value={selectedInspectorUid}
                      onChange={(e) => setSelectedInspectorUid(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white text-slate-900"
                    >
                      {activeInspectors.map((ins) => (
                        <option key={ins.uid} value={ins.uid}>
                          {ins.firstName} {ins.lastName} ({ins.login})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Maktab mas’ulining tasdiqlangan rasmiy izohi
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={5}
                  maxLength={600}
                  value={officialNote}
                  onChange={(e) => setOfficialNote(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setReviewingCase(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={submitting || (caseDecisionMode === 'forward' && activeInspectors.length === 0)}
                  className="px-4 py-2 rounded-lg bg-[#081121] text-white text-sm font-semibold hover:bg-blue-900 disabled:opacity-50"
                >
                  {submitting
                    ? 'Yuborilmoqda...'
                    : caseDecisionMode === 'forward'
                      ? 'Tasdiqlash va yuborish'
                      : 'Yopish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CLASS CREATE/EDIT MODAL */}
      {classModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingClass ? `${editingClass.name} sinfini tahrirlash` : 'Yangi sinf yaratish'}
              </h3>
              <button type="button" onClick={() => setClassModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSaveClass} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sinf nomi</label>
                  <input
                    type="text"
                    required
                    value={clsName}
                    onChange={(e) => setClsName(e.target.value)}
                    placeholder="Masalan: 9-A"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sinf darajasi (1–11)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={11}
                    required
                    value={clsGradeLevel}
                    onChange={(e) => setClsGradeLevel(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">O‘quv yili</label>
                  <input
                    type="text"
                    required
                    value={clsYear}
                    onChange={(e) => setClsYear(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Asosiy xona raqami
                  </label>
                  <input
                    type="text"
                    value={clsRoom}
                    onChange={(e) => setClsRoom(e.target.value)}
                    placeholder="Masalan: 204"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Sinf rahbari (3 ta 0-ball ogohlantirishlari uchun)
                </label>
                <select
                  value={clsHomeroomId}
                  onChange={(e) => setClsHomeroomId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white"
                >
                  <option value="">Tanlanmagan</option>
                  {teachers.map((t) => (
                    <option key={t.uid} value={t.uid}>
                      {t.firstName} {t.lastName} ({t.subject})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Sinfga biriktirilgan fan o‘qituvchilari
                </label>
                {teachers.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Avval «O‘qituvchilar» bo‘limidan o‘qituvchi qo‘shing.
                  </p>
                ) : (
                  <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-lg p-2.5 space-y-1.5">
                    {teachers.map((t) => {
                      const checked = clsTeacherIds.includes(t.uid);
                      return (
                        <label
                          key={t.uid}
                          className="flex items-center gap-2.5 text-sm text-slate-800 cursor-pointer py-1 px-1.5 rounded hover:bg-slate-50"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setClsTeacherIds((prev) => [...prev, t.uid]);
                              } else {
                                setClsTeacherIds((prev) => prev.filter((id) => id !== t.uid));
                              }
                            }}
                            className="rounded border-slate-300 text-blue-700"
                          />
                          <span>
                            {t.firstName} {t.lastName} · <span className="text-slate-500">{t.subject}</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setClassModalOpen(false)}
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

      {/* SCHEDULE ENTRY MODAL */}
      {scheduleModalOpen && activeClass && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {activeClass.name} · {editingSchedule ? 'Darsni tahrirlash' : 'Dars qo‘shish'}
              </h3>
              <button type="button" onClick={() => setScheduleModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSaveSchedule} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Hafta kuni</label>
                  <select
                    value={schDay}
                    onChange={(e) => setSchDay(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {DAYS_OF_WEEK.map((d) => (
                      <option key={d.value} value={d.value}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Dars tartibi</label>
                  <select
                    value={schOrder}
                    onChange={(e) => {
                      const ord = Number(e.target.value);
                      setSchOrder(ord);
                      if (DEFAULT_LESSON_TIMES[ord]) {
                        setSchStart(DEFAULT_LESSON_TIMES[ord].start);
                        setSchEnd(DEFAULT_LESSON_TIMES[ord].end);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <option key={n} value={n}>
                        {n}-dars
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Boshlanish</label>
                  <input
                    type="time"
                    required
                    value={schStart}
                    onChange={(e) => setSchStart(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tugash</label>
                  <input
                    type="time"
                    required
                    value={schEnd}
                    onChange={(e) => setSchEnd(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Fan nomi</label>
                <input
                  type="text"
                  required
                  value={schSubject}
                  onChange={(e) => setSchSubject(e.target.value)}
                  placeholder="Masalan: Matematika"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">O‘qituvchi</label>
                <select
                  value={schTeacherId}
                  onChange={(e) => setSchTeacherId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="">Tanlang...</option>
                  {teachers.map((t) => (
                    <option key={t.uid} value={t.uid}>
                      {t.firstName} {t.lastName} ({t.subject})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Xona raqami</label>
                <input
                  type="text"
                  required
                  value={schRoom}
                  onChange={(e) => setSchRoom(e.target.value)}
                  placeholder="Masalan: 305"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Uyga vazifa (ixtiyoriy)
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={schHomework}
                  onChange={(e) => setSchHomework(e.target.value)}
                  placeholder="Masalan: 14-mashq, 45-bet..."
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setScheduleModalOpen(false)}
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

      {/* TEACHER CREATE/EDIT MODAL */}
      {teacherModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingTeacher ? 'O‘qituvchini tahrirlash' : 'Yangi o‘qituvchi qo‘shish'}
              </h3>
              <button type="button" onClick={() => setTeacherModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            {!editingTeacher && (
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-4">
                <button
                  type="button"
                  onClick={() => setTeacherCreateMethod('credentials')}
                  className={`py-1.5 px-2 rounded text-xs font-semibold ${
                    teacherCreateMethod === 'credentials' ? 'bg-[#081121] text-white' : 'text-slate-700'
                  }`}
                >
                  Login va parol bilan
                </button>
                <button
                  type="button"
                  onClick={() => setTeacherCreateMethod('google')}
                  className={`py-1.5 px-2 rounded text-xs font-semibold ${
                    teacherCreateMethod === 'google' ? 'bg-[#081121] text-white' : 'text-slate-700'
                  }`}
                >
                  Google Email taklifi
                </button>
              </div>
            )}

            <form onSubmit={handleSaveTeacher} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ism</label>
                  <input
                    type="text"
                    required
                    value={tFirstName}
                    onChange={(e) => setTFirstName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Familiya</label>
                  <input
                    type="text"
                    required
                    value={tLastName}
                    onChange={(e) => setTLastName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Fani</label>
                <input
                  type="text"
                  required
                  value={tSubject}
                  onChange={(e) => setTSubject(e.target.value)}
                  placeholder="Masalan: Matematika"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Telegram manzili
                </label>
                <input
                  type="text"
                  value={tTelegram}
                  onChange={(e) => setTTelegram(e.target.value)}
                  placeholder="@ustoz_username"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              {!editingTeacher && teacherCreateMethod === 'credentials' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Login</label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      value={tLogin}
                      onChange={(e) => setTLogin(e.target.value)}
                      placeholder="ustoz_matematika"
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Parol</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={tPassword}
                      onChange={(e) => setTPassword(e.target.value)}
                      placeholder="Kamida 6 ta belgi"
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </>
              )}

              {!editingTeacher && teacherCreateMethod === 'google' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    O‘qituvchining Google Email manzili
                  </label>
                  <input
                    type="email"
                    required
                    value={tGoogleEmail}
                    onChange={(e) => setTGoogleEmail(e.target.value)}
                    placeholder="ustoz@gmail.com"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              )}

              {editingTeacher && (
                <label className="flex items-center gap-2 text-sm text-slate-800 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={tIsActive}
                    onChange={(e) => setTIsActive(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>O‘qituvchi hisobi faol</span>
                </label>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setTeacherModalOpen(false)}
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

      {/* INSPECTOR CREATE/EDIT MODAL */}
      {inspectorModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingInspector ? 'Inspektorni tahrirlash' : 'Profilaktika inspektorini qo‘shish'}
              </h3>
              <button type="button" onClick={() => setInspectorModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            {!editingInspector && (
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-4">
                <button
                  type="button"
                  onClick={() => setInspectorCreateMethod('credentials')}
                  className={`py-1.5 px-2 rounded text-xs font-semibold ${
                    inspectorCreateMethod === 'credentials' ? 'bg-[#081121] text-white' : 'text-slate-700'
                  }`}
                >
                  Login va parol bilan
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorCreateMethod('google')}
                  className={`py-1.5 px-2 rounded text-xs font-semibold ${
                    inspectorCreateMethod === 'google' ? 'bg-[#081121] text-white' : 'text-slate-700'
                  }`}
                >
                  Google Email taklifi
                </button>
              </div>
            )}

            <form onSubmit={handleSaveInspector} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ism</label>
                  <input
                    type="text"
                    required
                    value={insFirstName}
                    onChange={(e) => setInsFirstName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Familiya</label>
                  <input
                    type="text"
                    required
                    value={insLastName}
                    onChange={(e) => setInsLastName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Telegram manzili (ixtiyoriy)
                </label>
                <input
                  type="text"
                  value={insTelegram}
                  onChange={(e) => setInsTelegram(e.target.value)}
                  placeholder="@inspektor_131"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              {!editingInspector && inspectorCreateMethod === 'credentials' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Login</label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      value={insLogin}
                      onChange={(e) => setInsLogin(e.target.value)}
                      placeholder="inspektor_131"
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Parol</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={insPassword}
                      onChange={(e) => setInsPassword(e.target.value)}
                      placeholder="Kamida 6 ta belgi"
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </>
              )}

              {!editingInspector && inspectorCreateMethod === 'google' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Inspektorning Google Email manzili
                  </label>
                  <input
                    type="email"
                    required
                    value={insGoogleEmail}
                    onChange={(e) => setInsGoogleEmail(e.target.value)}
                    placeholder="inspektor@gmail.com"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              )}

              {editingInspector && (
                <label className="flex items-center gap-2 text-sm text-slate-800 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={insIsActive}
                    onChange={(e) => setInsIsActive(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Inspektor hisobi faol</span>
                </label>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setInspectorModalOpen(false)}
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

      {/* STUDENT REJECTION MODAL */}
      {rejectingStudent && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-2">
              Arizani rad etish: {rejectingStudent.firstName} {rejectingStudent.lastName}
            </h3>
            <form onSubmit={handleRejectStudent} className="space-y-4">
              <textarea
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Rad etish sababi (ixtiyoriy)..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectingStudent(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold"
                >
                  Rad etish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADMIN GRADE EDIT MODAL */}
      {editingGrade && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-1">Bahoni tahrirlash</h3>
            <p className="text-xs text-slate-600 mb-4">
              {editingGrade.studentName} · {editingGrade.subject} ({editingGrade.date})
            </p>
            <div className="space-y-4">
              <div className="grid grid-cols-6 gap-2">
                {[0, 1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setEditGradeScore(s)}
                    className={`py-2 rounded-lg font-mono-num font-bold border ${
                      editGradeScore === s
                        ? 'bg-[#081121] text-white border-[#081121]'
                        : 'border-slate-300 text-slate-800'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={editGradeComment}
                onChange={(e) => setEditGradeComment(e.target.value)}
                placeholder="O‘zgartirish sababi..."
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingGrade(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold"
                >
                  Bekor qilish
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await updateGradeByStaff({
                      actor: profile,
                      grade: editingGrade,
                      newScore: editGradeScore,
                      comment: editGradeComment || 'Administrator tomonidan qayta ko‘rildi',
                    });
                    setEditingGrade(null);
                    notifyBanner('success', 'Baho yangilandi.');
                  }}
                  className="px-4 py-2 rounded-lg bg-[#081121] text-white text-sm font-semibold"
                >
                  Saqlash
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* ROSTER STUDENT ADD / EDIT MODAL */}
      {rosterModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingRosterStudent ? 'O‘quvchini tahrirlash' : 'Sinf ro‘yxatiga o‘quvchi qo‘shish'}
              </h3>
              <button type="button" onClick={() => setRosterModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSaveRosterStudent} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Familiya</label>
                <input
                  type="text"
                  required
                  value={rLastName}
                  onChange={(e) => setRLastName(e.target.value)}
                  placeholder="Masalan: Abdusattorova"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ism</label>
                <input
                  type="text"
                  required
                  value={rFirstName}
                  onChange={(e) => setRFirstName(e.target.value)}
                  placeholder="Masalan: Munisaxon"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tartib raqami (ixtiyoriy)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={rOrderNumber}
                    onChange={(e) => setROrderNumber(e.target.value)}
                    placeholder="Masalan: 22"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sinf</label>
                  <select
                    value={rClassId}
                    onChange={(e) => setRClassId(e.target.value)}
                    disabled={!editingRosterStudent}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 disabled:bg-slate-50"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Izoh (ixtiyoriy)
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={rNotes}
                  onChange={(e) => setRNotes(e.target.value)}
                  placeholder="Masalan: Bir xil ismli yozuvni ajratish uchun eslatma..."
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setRosterModalOpen(false)}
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

      {/* ROSTER STUDENT DELETE CONFIRMATION MODAL */}
      {deletingRosterStudent && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-2">O‘quvchini ro‘yxatdan o‘chirish</h3>
            <p className="text-sm text-slate-700 mb-4">
              <strong>
                {deletingRosterStudent.orderNumber ? `${deletingRosterStudent.orderNumber}. ` : ''}
                {deletingRosterStudent.lastName} {deletingRosterStudent.firstName}
              </strong>{' '}
              ({deletingRosterStudent.className}) yozuvini ro‘yxatdan o‘chirishni tasdiqlaysizmi?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingRosterStudent(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700"
              >
                Bekor qilish
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmDeleteRosterStudent}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-50"
              >
                {submitting ? 'O‘chirilmoqda...' : 'O‘chirish'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* APPROVE & LINK PENDING STUDENT TO CLASS ROSTER MODAL */}
      {approvingPendingStudent && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Link2 className="w-5 h-5 text-blue-700" />
                O‘quvchini tasdiqlash va sinf ro‘yxatiga bog‘lash
              </h3>
              <button type="button" onClick={() => setApprovingPendingStudent(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <p className="text-xs text-slate-600 mb-4">
              Ro‘yxatdan o‘tgan o‘quvchi:{' '}
              <strong className="text-slate-900">
                {approvingPendingStudent.firstName} {approvingPendingStudent.lastName}
              </strong>{' '}
              ({approvingPendingStudent.className} · {approvingPendingStudent.login}). Agar ushbu o‘quvchi sinf
              ro‘yxatida oldindan mavjud bo‘lsa, tegishli yozuvga bog‘lang (barcha oldingi baho va belgilar saqlanadi).
            </p>
            <form onSubmit={handleConfirmApproveWithLink} className="space-y-4">
              <div className="space-y-2 max-h-64 overflow-y-auto border border-slate-200 rounded-xl p-2.5">
                <label className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer text-xs">
                  <input
                    type="radio"
                    name="linkRosterUid"
                    checked={selectedLinkRosterUid === ''}
                    onChange={() => setSelectedLinkRosterUid('')}
                    className="mt-0.5"
                  />
                  <div>
                    <p className="font-bold text-slate-900">Yangi alohida yozuv sifatida tasdiqlash</p>
                    <p className="text-slate-500">Mavjud ro‘yxat yozuviga bog‘lamasdan tasdiqlanadi</p>
                  </div>
                </label>

                {getUnregisteredEntriesForClass(approvingPendingStudent.classId).map((entry) => {
                  const isNameMatch =
                    entry.firstName.trim().toLowerCase() ===
                      approvingPendingStudent.firstName.trim().toLowerCase() &&
                    entry.lastName.trim().toLowerCase() ===
                      approvingPendingStudent.lastName.trim().toLowerCase();
                  return (
                    <label
                      key={entry.uid}
                      className={`flex items-start gap-2.5 p-2 rounded-lg cursor-pointer text-xs ${
                        isNameMatch ? 'bg-emerald-50/70 border border-emerald-200' : 'hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="linkRosterUid"
                        checked={selectedLinkRosterUid === entry.uid}
                        onChange={() => setSelectedLinkRosterUid(entry.uid)}
                        className="mt-0.5"
                      />
                      <div className="flex-1">
                        <p className="font-bold text-slate-900">
                          {entry.orderNumber ? `${entry.orderNumber}. ` : ''}
                          {entry.lastName} {entry.firstName}
                          {isNameMatch && (
                            <span className="ml-2 text-emerald-700 font-bold">· Ism mos</span>
                          )}
                        </p>
                        {entry.notes && <p className="text-slate-600 mt-0.5">{entry.notes}</p>}
                      </div>
                    </label>
                  );
                })}
              </div>

              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setApprovingPendingStudent(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-600 disabled:opacity-50"
                >
                  {submitting ? 'Tasdiqlanmoqda...' : 'Tasdiqlash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESET GRADING SYSTEM CONFIRMATION MODAL */}
      {resetGradesModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-600" />
                Baholar tizimini to‘liq qayta boshlash
              </h3>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setResetGradesModalOpen(false)}
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleConfirmResetAllGrades} className="space-y-4">
              <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs text-red-950 space-y-1.5">
                <p className="font-bold">Tozalanadigan ma’lumotlar:</p>
                <ul className="list-disc pl-4 space-y-1">
                  <li>
                    Barcha sinf va fanlardagi dars baholari (0–5 ball) va baholar tarixi:{' '}
                    <strong className="font-mono-num">{grades.length} ta</strong>
                  </li>
                  <li>
                    3 ta ketma-ket 0 ball sababli yaratilgan avtomatik ogohlantirishlar:{' '}
                    <strong className="font-mono-num">{zeroStreakAlertsCount} ta</strong>
                  </li>
                  <li>
                    Ketma-ket 0 ball hisoblagichi 0 ga tushiriladigan o‘quvchilar:{' '}
                    <strong className="font-mono-num">{studentsWithZeroStreakCount} nafar</strong>
                  </li>
                </ul>
              </div>

              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-950 space-y-1">
                <p className="font-bold">Saqlanib qoladigan ma’lumotlar (tegilmaydi):</p>
                <p className="leading-relaxed">
                  O‘quvchilar va o‘qituvchilar ro‘yxati hamda profillari, sinflar, dars jadvallari va fanlar,
                  login/parollar, qizil ogohlantirish belgilari va ularning tarixi, administrator sozlamalari.
                </p>
              </div>

              <div className="rounded-xl bg-blue-50 border border-blue-200 p-3.5 text-xs text-blue-950 flex items-start gap-2.5">
                <Download className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <p>
                  Tozalash bajarilishidan oldin mavjud baholar va 0-ball ogohlantirishlarining to‘liq{' '}
                  <strong>JSON zaxira nusxasi</strong> avtomatik yaratiladi va qurilmangizga yuklab olinadi.
                </p>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-800 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={resetConfirmChecked}
                  onChange={(e) => setResetConfirmChecked(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  Avval zaxira nusxasi yuklab olinishini hamda faqat baholar tizimi bo‘sh holatga qaytarilishini
                  tasdiqlayman.
                </span>
              </label>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tasdiqlash uchun <strong className="text-red-700">TOZALASH</strong> so‘zini kiriting
                </label>
                <input
                  type="text"
                  required
                  value={resetConfirmWord}
                  onChange={(e) => setResetConfirmWord(e.target.value)}
                  placeholder="TOZALASH"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 font-semibold"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setResetGradesModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={
                    submitting ||
                    !resetConfirmChecked ||
                    resetConfirmWord.trim().toUpperCase() !== 'TOZALASH'
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-50"
                >
                  <RotateCcw className="w-4 h-4" />
                  {submitting ? 'Zaxira olinmoqda va tozalanmoqda...' : 'Zaxira yaratish va tozalash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* EVENT CREATE/EDIT MODAL */}
      {eventModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingEvent ? 'Tadbirni tahrirlash' : 'Yangi tadbir yaratish'}
              </h3>
              <button type="button" onClick={() => setEventModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSaveEvent} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tadbir nomi</label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  placeholder="Masalan: Respublika fan olimpiadasi saralash bosqichi"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sana</label>
                  <input
                    type="date"
                    required
                    value={evDate}
                    onChange={(e) => setEvDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Vaqt</label>
                  <input
                    type="time"
                    required
                    value={evTime}
                    onChange={(e) => setEvTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Joy / Xona</label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={evLocation}
                    onChange={(e) => setEvLocation(e.target.value)}
                    placeholder="Majlislar zali"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Umumiy o‘rinlar soni
                  </label>
                  <input
                    type="number"
                    min={editingEvent?.registeredCount || 1}
                    max={5000}
                    required
                    value={evTotalCapacity}
                    onChange={(e) => setEvTotalCapacity(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Har bir sinf uchun limit
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    required
                    value={evPerClassLimit}
                    onChange={(e) => setEvPerClassLimit(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono-num"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tadbir rasmi (URL yoki fayldan yuklash)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={evImageUrl}
                    onChange={(e) => setEvImageUrl(e.target.value)}
                    placeholder="https://... yoki fayl yuklang"
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer shrink-0">
                    <ImagePlus className="w-4 h-4" />
                    {evImageUploading ? 'Yuklanmoqda...' : 'Rasm tanlash'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleEventImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                {evImageUrl && (
                  <div className="mt-2 relative rounded-lg overflow-hidden border border-slate-200 h-32">
                    <img
                      src={evImageUrl}
                      alt="Oldindan ko'rish"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setEvImageUrl('')}
                      className="absolute top-1.5 right-1.5 p-1 rounded-md bg-slate-900/75 text-white hover:bg-slate-900"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tavsif</label>
                <textarea
                  rows={4}
                  required
                  maxLength={2500}
                  value={evDesc}
                  onChange={(e) => setEvDesc(e.target.value)}
                  placeholder="Tadbir shartlari, qatnashish tartibi va mukofotlar haqida..."
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={evIsPublished}
                  onChange={(e) => setEvIsPublished(e.target.checked)}
                />
                <span>O‘quvchilar kabinetida e’lon qilinsin</span>
              </label>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEventModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={submitting || evImageUploading}
                  className="px-4 py-2 rounded-lg bg-[#081121] text-white text-sm font-semibold hover:bg-blue-900 disabled:opacity-50"
                >
                  {submitting ? 'Saqlanmoqda...' : 'Saqlash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EVENT PARTICIPANTS MODAL */}
      {participantsEvent && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full p-6 max-h-[85vh] flex flex-col">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{participantsEvent.title}</h3>
                <p className="text-xs text-slate-500 font-mono-num mt-0.5">
                  Qatnashchilar: {participantsEvent.registeredCount} / {participantsEvent.totalCapacity} ·
                  Sinf limiti: {participantsEvent.perClassLimit}
                </p>
              </div>
              <button type="button" onClick={() => setParticipantsEvent(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {eventRegistrations.filter((r) => r.eventId === participantsEvent.id).length === 0 ? (
                <p className="text-sm text-slate-500 py-10 text-center">
                  Hozircha hech kim ro‘yxatdan o‘tmagan.
                </p>
              ) : (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-2 pr-3">№</th>
                      <th className="py-2 pr-3">O‘quvchi</th>
                      <th className="py-2 pr-3">Sinf</th>
                      <th className="py-2 text-right">Amal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {eventRegistrations
                      .filter((r) => r.eventId === participantsEvent.id)
                      .map((reg, idx) => (
                        <tr key={reg.id}>
                          <td className="py-2.5 pr-3 font-mono-num text-slate-500">{idx + 1}</td>
                          <td className="py-2.5 pr-3 font-semibold text-slate-900">{reg.studentName}</td>
                          <td className="py-2.5 pr-3 text-slate-700">{reg.className}</td>
                          <td className="py-2.5 text-right">
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => handleRemoveParticipant(reg)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Chiqarish
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SCHOOL NEWS CREATE/EDIT MODAL */}
      {newsModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingNews ? 'Yangilikni tahrirlash' : 'Maktab yangiligini qo‘shish'}
              </h3>
              <button type="button" onClick={() => setNewsModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSaveNews} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Sarlavha</label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={nwTitle}
                  onChange={(e) => setNwTitle(e.target.value)}
                  placeholder="Masalan: 131-IDUM o‘quvchilari fan olimpiadasida g‘olib bo‘ldi"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Bo‘lim</label>
                  <select
                    value={nwCategory}
                    onChange={(e) => setNwCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="Yangilik">Yangilik</option>
                    <option value="E’lon">E’lon</option>
                    <option value="Yutuqlar">Yutuqlar</option>
                    <option value="Olimpiada">Olimpiada</option>
                    <option value="Sport">Sport</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sana</label>
                  <input
                    type="date"
                    required
                    value={nwPublishedDate}
                    onChange={(e) => setNwPublishedDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Rasm (URL yoki fayl yuklash)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={nwImageUrl}
                    onChange={(e) => setNwImageUrl(e.target.value)}
                    placeholder="https://... yoki rasm tanlang"
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer shrink-0">
                    <ImagePlus className="w-4 h-4" />
                    {nwImageUploading ? 'Yuklanmoqda...' : 'Rasm tanlash'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleNewsImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                {nwImageUrl && (
                  <div className="mt-2 relative rounded-lg overflow-hidden border border-slate-200 h-32">
                    <img
                      src={nwImageUrl}
                      alt="Oldindan ko'rish"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setNwImageUrl('')}
                      className="absolute top-1.5 right-1.5 p-1 rounded-md bg-slate-900/75 text-white hover:bg-slate-900"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Qisqacha mazmun (ixtiyoriy)
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={nwSummary}
                  onChange={(e) => setNwSummary(e.target.value)}
                  placeholder="Kartochkada ko‘rinadigan qisqa izoh..."
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">To‘liq matn</label>
                <textarea
                  rows={5}
                  required
                  maxLength={5000}
                  value={nwContent}
                  onChange={(e) => setNwContent(e.target.value)}
                  placeholder="Yangilikning batafsil matni..."
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={nwIsPublished}
                  onChange={(e) => setNwIsPublished(e.target.checked)}
                />
                <span>Nashr etish (o‘quvchilarga ko‘rinsin)</span>
              </label>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setNewsModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={submitting || nwImageUploading}
                  className="px-4 py-2 rounded-lg bg-[#081121] text-white text-sm font-semibold hover:bg-blue-900 disabled:opacity-50"
                >
                  {submitting ? 'Saqlanmoqda...' : 'Saqlash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ADMIN DAILY ATTENDANCE CONFIRMATION MODAL */}
      {attConfirmOpen && attActiveClass && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Davomatni saqlashni tasdiqlang</h3>
              <button type="button" onClick={() => setAttConfirmOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm space-y-2">
              <p className="font-bold text-slate-900">
                {attActiveClass.name} sinfi · {attDate}
              </p>
              <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs font-semibold">
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 py-2 text-emerald-800">
                  Keldi: {attSummary.present}
                </div>
                <div className="rounded-lg bg-red-50 border border-red-200 py-2 text-red-700">
                  Kelmadi: {attSummary.absent}
                </div>
                <div className="rounded-lg bg-amber-50 border border-amber-200 py-2 text-amber-800">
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
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700"
              >
                Bekor qilish
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmSaveAdminAttendance}
                className="px-4 py-2 rounded-lg bg-[#081121] text-white text-sm font-semibold hover:bg-blue-900 disabled:opacity-50"
              >
                {submitting ? 'Saqlanmoqda...' : 'Tasdiqlash va saqlash'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PARENT APPROVAL & CHILD-LINKING MODAL */}
      {approvingParent && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Ota-onani tasdiqlash va farzandga biriktirish
              </h3>
              <button type="button" onClick={() => setApprovingParent(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1">
              <p className="font-bold text-slate-900">
                Ota-ona: {approvingParent.firstName} {approvingParent.lastName}
              </p>
              <p className="text-slate-600">
                Ko‘rsatilgan farzand: <strong>{approvingParent.childStudentName || '—'}</strong> · Sinf:{' '}
                <strong>{approvingParent.childClassName || '—'}</strong>
              </p>
            </div>
            <form onSubmit={handleConfirmApproveParent} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tasdiqlangan o‘quvchini tanlang
                </label>
                <select
                  required
                  value={selectedChildStudentUid}
                  onChange={(e) => setSelectedChildStudentUid(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white text-slate-900"
                >
                  <option value="">O‘quvchini tanlang...</option>
                  {approvedStudents
                    .slice()
                    .sort((a, b) => {
                      const aMatch = a.classId === approvingParent.childClassId ? 0 : 1;
                      const bMatch = b.classId === approvingParent.childClassId ? 0 : 1;
                      if (aMatch !== bMatch) return aMatch - bMatch;
                      return (
                        a.className.localeCompare(b.className) ||
                        a.lastName.localeCompare(b.lastName)
                      );
                    })
                    .map((s) => (
                      <option key={s.uid} value={s.uid}>
                        {s.className} — {s.lastName} {s.firstName}
                      </option>
                    ))}
                </select>
              </div>
              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setApprovingParent(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={submitting || !selectedChildStudentUid}
                  className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-600 disabled:opacity-50"
                >
                  {submitting ? 'Saqlanmoqda...' : 'Bog‘lash va tasdiqlash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PARENT REJECTION MODAL */}
      {rejectingParent && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Ota-ona arizasini rad etish: {rejectingParent.firstName} {rejectingParent.lastName}
              </h3>
              <button type="button" onClick={() => setRejectingParent(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleRejectParentSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Rad etish sababi
                </label>
                <textarea
                  rows={3}
                  maxLength={300}
                  value={parentRejectReason}
                  onChange={(e) => setParentRejectReason(e.target.value)}
                  placeholder="Masalan: Ko‘rsatilgan sinfda bunday o‘quvchi topilmadi..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setRejectingParent(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-red-700 text-white text-sm font-semibold hover:bg-red-600 disabled:opacity-50"
                >
                  {submitting ? 'Saqlanmoqda...' : 'Rad etish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* E-KUTUBXONA PDF CREATE/EDIT MODAL */}
      {libModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full p-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-[#0A1E3D]">
                  {editingBook ? 'PDF kitobni tahrirlash' : 'E-Kutubxonaga PDF kitob qo‘shish'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kitob formati faqat PDF (.pdf fayl yoki PDF havola) bo‘lishi talab etiladi.
                </p>
              </div>
              <button type="button" onClick={() => setLibModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            {lbModalError && (
              <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-800">
                {lbModalError}
              </div>
            )}

            <form onSubmit={handleSaveLibraryBook} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kitob nomi *
                </label>
                <input
                  type="text"
                  required
                  maxLength={200}
                  value={lbTitle}
                  onChange={(e) => setLbTitle(e.target.value)}
                  placeholder="Masalan: Geometriya: Planimetriya va Stereometriya"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Muallif *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={lbAuthor}
                    onChange={(e) => setLbAuthor(e.target.value)}
                    placeholder="Masalan: A. Pogorelov"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bo‘lim *
                  </label>
                  <select
                    value={lbCategory}
                    onChange={(e) =>
                      setLbCategory(e.target.value as 'textbook' | 'fiction' | 'olympiad')
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-900"
                  >
                    <option value="textbook">Darsliklar</option>
                    <option value="fiction">Badiiy adabiyot</option>
                    <option value="olympiad">Olimpiada</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Fan nomi *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={lbSubject}
                    onChange={(e) => setLbSubject(e.target.value)}
                    placeholder="Matematika"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sinf ko‘rsatkichi *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={lbGradeLabel}
                    onChange={(e) => setLbGradeLabel(e.target.value)}
                    placeholder="9–11-sinf"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Betlar soni *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={5000}
                    value={lbPagesCount}
                    onChange={(e) => setLbPagesCount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kutubxonadagi nusxa *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    max={500}
                    value={lbTotalCopies}
                    onChange={(e) => setLbTotalCopies(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 font-mono-num"
                  />
                </div>
              </div>

              {/* PDF FORMAT SOURCE */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0A1E3D] flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#C69214]" />
                    Kitob fayli (faqat PDF format) *
                  </span>
                  <div className="inline-flex rounded-lg bg-slate-200/80 p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        setLbSourceType('upload');
                        if (!lbPdfUrl.startsWith('data:application/pdf')) {
                          setLbPdfUrl('');
                        }
                        setLbModalError(null);
                      }}
                      className={`px-2.5 py-1 rounded-md whitespace-nowrap transition-colors ${
                        lbSourceType === 'upload'
                          ? 'bg-[#0A1E3D] text-[#F2BA1D]'
                          : 'text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      .PDF fayl yuklash
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLbSourceType('url');
                        if (lbPdfUrl.startsWith('data:application/pdf')) {
                          setLbPdfUrl('');
                          setLbFileName('');
                          setLbFileSizeKb(0);
                        }
                        setLbModalError(null);
                      }}
                      className={`px-2.5 py-1 rounded-md whitespace-nowrap transition-colors ${
                        lbSourceType === 'url'
                          ? 'bg-[#0A1E3D] text-[#F2BA1D]'
                          : 'text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      PDF havola (URL)
                    </button>
                  </div>
                </div>

                {lbSourceType === 'upload' ? (
                  <div className="space-y-2">
                    <label className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-4 cursor-pointer hover:border-[#0A1E3D] transition-colors text-center">
                      <Upload className="w-5 h-5 text-[#0A1E3D]" />
                      <span className="text-xs font-bold text-[#0A1E3D]">
                        {lbPdfUploading
                          ? 'PDF tekshirilmoqda va tayyorlanmoqda...'
                          : lbPdfUrl.startsWith('data:application/pdf')
                            ? 'Boshqa .pdf fayl tanlash'
                            : 'Kompyuter yoki telefondan .pdf fayl tanlang'}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Faqat .pdf formati · Maksimal hajmi 650 KB (kattaroq darsliklar uchun PDF havola kiriting)
                      </span>
                      <input
                        type="file"
                        accept=".pdf,application/pdf"
                        onChange={handleLibraryPdfUpload}
                        className="hidden"
                      />
                    </label>
                    {lbPdfUrl.startsWith('data:application/pdf') && (
                      <div className="flex items-center justify-between gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-900">
                        <span className="font-semibold truncate">
                          Tanlangan PDF: {lbFileName || 'kitob.pdf'}
                          {lbFileSizeKb > 0 ? ` (${lbFileSizeKb} KB)` : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setLbPdfUrl('');
                            setLbFileName('');
                            setLbFileSizeKb(0);
                          }}
                          className="text-emerald-800 hover:text-red-700 font-bold shrink-0"
                        >
                          Olib tashlash
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <input
                      type="url"
                      required
                      value={lbPdfUrl}
                      onChange={(e) => setLbPdfUrl(e.target.value)}
                      placeholder="https://example.uz/darslik.pdf"
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                    />
                    <p className="text-[11px] text-slate-500">
                      To‘g‘ridan-to‘g‘ri PDF hujjat manzilini (https://...) kiriting.
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Qisqacha tavsif *
                </label>
                <textarea
                  rows={3}
                  required
                  maxLength={2000}
                  value={lbDescription}
                  onChange={(e) => setLbDescription(e.target.value)}
                  placeholder="Kitob mazmuni, qamrab olingan mavzular va kimlar uchun mo‘ljallangani..."
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Asosiy boblar konspekti (ixtiyoriy, har bir bobni yangi qatordan yozing)
                </label>
                <textarea
                  rows={3}
                  value={lbChaptersText}
                  onChange={(e) => setLbChaptersText(e.target.value)}
                  placeholder={'1-bob: Kirish va asosiy tushunchalar\n2-bob: Amaliy mashqlar va misollar'}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-xs text-slate-900"
                />
              </div>

              <details className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <summary className="cursor-pointer text-xs font-bold text-[#0A1E3D]">
                  +15 Coin uchun 3 ta tekshiruv savoli (ixtiyoriy — bo‘sh qolsa avtomatik yaratiladi)
                </summary>
                <div className="mt-3 space-y-3">
                  {lbQuizQuestions.map((q, qIdx) => (
                    <div key={qIdx} className="rounded-lg bg-white border border-slate-200 p-2.5 space-y-2">
                      <input
                        type="text"
                        maxLength={300}
                        value={q.question}
                        onChange={(e) =>
                          setLbQuizQuestions((prev) =>
                            prev.map((item, idx) =>
                              idx === qIdx ? { ...item, question: e.target.value } : item
                            )
                          )
                        }
                        placeholder={`${qIdx + 1}-savol matni...`}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                        {q.options.map((opt, oIdx) => (
                          <div key={oIdx} className="flex items-center gap-1">
                            <input
                              type="radio"
                              name={`lbQuizCorrect_${qIdx}`}
                              checked={q.correctIndex === oIdx}
                              onChange={() =>
                                setLbQuizQuestions((prev) =>
                                  prev.map((item, idx) =>
                                    idx === qIdx ? { ...item, correctIndex: oIdx } : item
                                  )
                                )
                              }
                              title="To‘g‘ri javob"
                            />
                            <input
                              type="text"
                              maxLength={200}
                              value={opt}
                              onChange={(e) =>
                                setLbQuizQuestions((prev) =>
                                  prev.map((item, idx) =>
                                    idx === qIdx
                                      ? {
                                          ...item,
                                          options: item.options.map((old, i) =>
                                            i === oIdx ? e.target.value : old
                                          ),
                                        }
                                      : item
                                  )
                                )
                              }
                              placeholder={`Variant ${oIdx + 1}`}
                              className="w-full px-2 py-1 rounded border border-slate-300 text-[11px] text-slate-900"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </details>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={lbIsPublished}
                  onChange={(e) => setLbIsPublished(e.target.checked)}
                />
                <span>Nashr etish (o‘quvchilarning E-Kutubxona bo‘limida darhol ko‘rinsin)</span>
              </label>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setLibModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={submitting || lbPdfUploading}
                  className="px-4 py-2 rounded-lg bg-[#0A1E3D] text-[#F2BA1D] text-sm font-bold hover:bg-[#122e5c] disabled:opacity-50"
                >
                  {submitting ? 'Saqlanmoqda...' : 'Saqlash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADMIN E-KUTUBXONA PDF PREVIEW MODAL */}
      {previewingBook && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-[#0A1E3D] text-white">
              <div className="min-w-0 pr-4">
                <p className="text-[11px] font-bold text-[#F2BA1D]">
                  {previewingBook.subject} · {previewingBook.gradeLabel} · {previewingBook.pagesCount} bet
                </p>
                <h3 className="text-base sm:text-lg font-bold truncate">{previewingBook.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewingBook(null)}
                className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                <strong>Muallif:</strong> {previewingBook.author} — {previewingBook.description}
              </p>
              {previewPdfTarget ? (
                <iframe
                  title={previewingBook.title}
                  src={previewPdfTarget.url}
                  className="w-full h-[460px] rounded-xl border border-slate-200 bg-slate-100"
                />
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-xs text-slate-500">
                  PDF hujjatni brauzer ichida ko‘rsatib bo‘lmadi. Quyidagi tugma orqali oching.
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                {previewPdfTarget && (
                  <a
                    href={previewPdfTarget.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0A1E3D] text-[#F2BA1D] text-xs font-extrabold hover:bg-[#122e5c]"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Yangi oynada ochish
                  </a>
                )}
                {previewPdfTarget &&
                  (previewingBook.sourceType === 'upload' ||
                    previewingBook.pdfUrl.startsWith('data:application/pdf')) && (
                    <a
                      href={previewPdfTarget.url}
                      download={previewingBook.fileName || `${previewingBook.title}.pdf`}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-bold hover:bg-slate-100"
                    >
                      <Download className="w-4 h-4" />
                      PDF yuklab olish
                    </a>
                  )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewingBook(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-white"
              >
                Yopish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN E-KUTUBXONA DELETE CONFIRMATION MODAL */}
      {confirmDeleteBook && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Kitobni o‘chirishni tasdiqlang</h3>
              <button type="button" onClick={() => setConfirmDeleteBook(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              «<strong>{confirmDeleteBook.title}</strong>» PDF kitobini E-Kutubxonadan o‘chirmoqchimisiz?
              Bu amal barcha o‘quvchilar ro‘yxatidan ham ushbu kitobni olib tashlaydi.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmDeleteBook(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Bekor qilish
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmDeleteBook}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50"
              >
                {submitting ? 'O‘chirilmoqda...' : 'Ha, o‘chirish'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN IDUM COIN STORE CREATE / EDIT MODAL */}
      {storeModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#0A1E3D] flex items-center gap-2">
                <Store className="w-5 h-5 text-[#C69214]" />
                {editingReward ? 'Sovg‘ani tahrirlash' : 'Coin do‘koniga sovg‘a qo‘shish'}
              </h3>
              <button type="button" onClick={() => setStoreModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            {rwModalError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                {rwModalError}
              </div>
            )}

            <form onSubmit={handleSaveRewardItem} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Sovg‘a nomi</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={160}
                  value={rwTitle}
                  onChange={(e) => setRwTitle(e.target.value)}
                  placeholder="Masalan: 131-IDUM brendli termokrujka"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Qisqa tavsif</label>
                <textarea
                  rows={2}
                  required
                  minLength={2}
                  maxLength={500}
                  value={rwDescription}
                  onChange={(e) => setRwDescription(e.target.value)}
                  placeholder="Sovg‘a haqida qisqa ma’lumot va olish shartlari..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Narxi (IDUM Coin)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={100000}
                    value={rwCostCoins}
                    onChange={(e) => setRwCostCoins(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono-num text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Zaxira soni (dona)
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    max={10000}
                    value={rwStock}
                    onChange={(e) => setRwStock(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono-num text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kategoriya</label>
                  <select
                    value={rwCategory}
                    onChange={(e) => setRwCategory(e.target.value as RewardItem['category'])}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white text-slate-900"
                  >
                    <option value="gift">Esdalik sovg‘a</option>
                    <option value="book">Kitob / Qo‘llanma</option>
                    <option value="pass">Imtiyoz / Chipta</option>
                    <option value="certificate">Faxriy yorliq</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ikonka</label>
                  <select
                    value={rwIconName}
                    onChange={(e) => setRwIconName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white text-slate-900"
                  >
                    <option value="Gift">Sovg‘a (Gift)</option>
                    <option value="BookOpen">Kitob (BookOpen)</option>
                    <option value="Ticket">Chipta (Ticket)</option>
                    <option value="Award">Yorliq / Kubok (Award)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Sovg‘a rasmi (ixtiyoriy)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">
                    <ImagePlus className="w-4 h-4 text-[#C69214]" />
                    {rwImageUploading ? 'Yuklanmoqda...' : 'Rasm yuklash'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleRewardImageUpload}
                      disabled={rwImageUploading}
                    />
                  </label>
                  {rwImageUrl && (
                    <div className="flex items-center gap-2">
                      <img
                        src={rwImageUrl}
                        alt="Reward"
                        className="w-12 h-12 rounded-lg object-cover border border-slate-200"
                      />
                      <button
                        type="button"
                        onClick={() => setRwImageUrl('')}
                        className="text-xs font-semibold text-red-600 hover:underline"
                      >
                        O‘chirish
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rwIsActive}
                  onChange={(e) => setRwIsActive(e.target.checked)}
                />
                <span>Do‘konda faol (o‘quvchilarga ko‘rinsin)</span>
              </label>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setStoreModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={submitting || rwImageUploading}
                  className="px-4 py-2 rounded-lg bg-[#0A1E3D] text-[#F2BA1D] text-sm font-bold hover:bg-[#122e5c] disabled:opacity-50"
                >
                  {submitting ? 'Saqlanmoqda...' : 'Saqlash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADMIN IDUM COIN STORE DELETE CONFIRMATION MODAL */}
      {confirmDeleteReward && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Sovg‘ani o‘chirishni tasdiqlang</h3>
              <button type="button" onClick={() => setConfirmDeleteReward(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              «<strong>{confirmDeleteReward.title}</strong>» sovg‘asini IDUM Coin do‘konidan o‘chirmoqchimisiz?
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmDeleteReward(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Bekor qilish
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmDeleteReward}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50"
              >
                {submitting ? 'O‘chirilmoqda...' : 'Ha, o‘chirish'}
              </button>
            </div>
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
