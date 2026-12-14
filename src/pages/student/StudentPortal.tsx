import React, { useEffect, useMemo, useState } from 'react';
import { collection, doc, limit, onSnapshot, query, where } from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Bookmark,
  Calendar,
  CalendarCheck,
  CalendarPlus,
  Camera,
  CheckCircle2,
  CheckSquare,
  ClipboardList,
  Clock,
  Coins,
  Compass,
  Download,
  ExternalLink,
  FileText,
  Flag,
  Flame,
  Gift,
  GraduationCap,
  Heart,
  HelpCircle,
  Home,
  Library,
  Lock,
  LogOut,
  MapPin,
  Medal,
  Megaphone,
  MessageSquareWarning,
  Newspaper,
  Play,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import campusFallbackImg from '../../assets/images/school_campus_architecture_1795146728566.jpg';
import { DailyQuestionCard } from '../../components/DailyQuestionCard';
import { Layout, NavItem } from '../../components/Layout';
import { LiveLessonTimerBanner, formatRoomLabel } from '../../components/LiveLessonTimerBanner';
import { MilliySertifikatSimulator } from '../../components/MilliySertifikatSimulator';
import { ProfilePanel } from '../../components/ProfilePanel';
import { GradeDistributionChart, SubjectAverageChart } from '../../components/SchoolCharts';
import { useWinterSeason } from '../../context/WinterSeasonContext';
import { StudentChatWorkspace } from '../../components/StudentChatWorkspace';
import { StudentMentoringCenter } from '../../components/StudentMentoringCenter';
import { StudentQrPassportCard } from '../../components/StudentQrPassportCard';
import {
  ProfileLookupTarget,
  UserProfileModal,
  toOwnViewableProfile,
} from '../../components/UserProfileModal';
import {
  BOOK_READER_SUMMARIES,
  LIBRARY_BOOKS,
  REWARD_ITEMS,
  SCHOOL_CLUBS,
  getBookMiniQuiz,
} from '../../data/schoolCatalogs';
import { OperationType, db, handleFirestoreError } from '../../firebase/config';
import {
  LIBRARY_BOOKS_SEED_KEY,
  bookConsultationSlotByStudent,
  cancelConsultationBookingByStudent,
  cancelLibraryReservationByStudent,
  createPdfBlobUrl,
  createStudentCertificate,
  deleteStudentCertificate,
  enrollInClub,
  formatFirestoreErrorUz,
  leaveClub,
  markNotificationRead,
  recordLibraryBookRead,
  redeemRewardCoin,
  registerStudentForEvent,
  reserveLibraryBookByStudent,
  signOutAccount,
  submitAppealByStudent,
  submitHomeworkByStudent,
  submitOnlineTestByStudent,
  submitTrustBoxMessage,
  toggleClassStoryReaction,
} from '../../services/schoolService';
import {
  AppealRecord,
  AttendanceRecord,
  BehaviorLog,
  ChatReadState,
  ClassAnnouncement,
  ClassChatMessage,
  ClassStory,
  ClassStoryReaction,
  ClassStoryReactionType,
  ClubEnrollment,
  ConsultationBooking,
  ConsultationSlot,
  DAYS_OF_WEEK,
  DEFAULT_LESSON_TIMES,
  DailyQuestionAnswer,
  EventRegistration,
  GradeRecord,
  HomeworkCompletion,
  HomeworkItem,
  HomeroomChatMessage,
  LibraryBook,
  LibraryReadRecord,
  LibraryReservation,
  MentorAnswer,
  MentorRequest,
  MilliySertifikatAttempt,
  NewYearGameReward,
  NotificationItem,
  OlympiadLevel,
  OnlineTest,
  OnlineTestSubmission,
  RewardItem,
  RewardRedemption,
  ScheduleEntry,
  SchoolClass,
  SchoolEvent,
  SchoolNews,
  SchoolSettings,
  StudentCertificate,
  StudentRanking,
  StudentRoster,
  TeacherPublic,
  TrustBoxMessage,
  TrustBoxRecipient,
  UserAccount,
} from '../../types/school';

interface StudentPortalProps {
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

export const StudentPortal: React.FC<StudentPortalProps> = ({ profile }) => {
  const { newYearMode } = useWinterSeason();
  const [activeTab, setActiveTab] = useState('overview');
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);

  const [roster, setRoster] = useState<StudentRoster | null>(null);
  const [schoolClass, setSchoolClass] = useState<SchoolClass | null>(null);
  const [schedules, setSchedules] = useState<ScheduleEntry[]>([]);
  const [grades, setGrades] = useState<GradeRecord[]>([]);
  const [rankings, setRankings] = useState<StudentRanking[]>([]);
  const [events, setEvents] = useState<SchoolEvent[]>([]);
  const [myEventRegs, setMyEventRegs] = useState<EventRegistration[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [schoolNews, setSchoolNews] = useState<SchoolNews[]>([]);
  const [behaviors, setBehaviors] = useState<BehaviorLog[]>([]);
  const [appeals, setAppeals] = useState<AppealRecord[]>([]);
  const [teachers, setTeachers] = useState<TeacherPublic[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // View controls
  const [scheduleView, setScheduleView] = useState<'matrix' | 'day'>('matrix');
  const [selectedDay, setSelectedDay] = useState<number>(() => {
    const day = new Date().getDay();
    return day >= 1 && day <= 6 ? day : 1;
  });
  const [gradeSubjectFilter, setGradeSubjectFilter] = useState('all');
  const [attendanceFilter, setAttendanceFilter] = useState<'all' | 'present' | 'absent' | 'excused'>('all');
  const [eventSearch, setEventSearch] = useState('');
  const [newsCategoryFilter, setNewsCategoryFilter] = useState('all');
  const [teacherSearch, setTeacherSearch] = useState('');
  const [profileSubTab, setProfileSubTab] = useState<'info' | 'notifications' | 'behavior' | 'teachers'>('info');

  // Drawers & Modals
  const [selectedEvent, setSelectedEvent] = useState<SchoolEvent | null>(null);
  const [registeringEventId, setRegisteringEventId] = useState<string | null>(null);
  const [eventActionError, setEventActionError] = useState<string | null>(null);
  const [selectedNews, setSelectedNews] = useState<SchoolNews | null>(null);

  const [appealTarget, setAppealTarget] = useState<{
    type: 'grade' | 'behavior';
    id: string;
    summary: string;
    teacherId: string;
    teacherName: string;
  } | null>(null);
  const [appealReason, setAppealReason] = useState('');
  const [submittingAppeal, setSubmittingAppeal] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [profileLookup, setProfileLookup] = useState<ProfileLookupTarget | null>(null);

  // Part 2 state: E-Library, Clubs, Trust Box, IDUM Coin & Badges
  const [libraryReads, setLibraryReads] = useState<LibraryReadRecord[]>([]);
  const [clubEnrollments, setClubEnrollments] = useState<ClubEnrollment[]>([]);
  const [trustMessages, setTrustMessages] = useState<TrustBoxMessage[]>([]);
  const [rewardRedemptions, setRewardRedemptions] = useState<RewardRedemption[]>([]);

  const [libraryBooks, setLibraryBooks] = useState<LibraryBook[]>([]);
  const [librarySeeded, setLibrarySeeded] = useState(false);
  const [libraryReservations, setLibraryReservations] = useState<LibraryReservation[]>([]);
  const [libraryCategory, setLibraryCategory] = useState<'all' | 'textbook' | 'fiction' | 'olympiad'>('all');
  const [librarySearch, setLibrarySearch] = useState('');
  const [readingBook, setReadingBook] = useState<LibraryBook | null>(null);
  const [showBookQuiz, setShowBookQuiz] = useState(false);
  const [bookQuizAnswers, setBookQuizAnswers] = useState<number[]>([-1, -1, -1]);
  const [bookQuizResult, setBookQuizResult] = useState<{
    score: number;
    passed: boolean;
    awarded: boolean;
  } | null>(null);
  const [submittingBookQuiz, setSubmittingBookQuiz] = useState(false);
  const [busyBookReserveId, setBusyBookReserveId] = useState<string | null>(null);
  const [busyClubId, setBusyClubId] = useState<string | null>(null);

  const liveReadingBook = useMemo(() => {
    if (!readingBook) return null;
    return libraryBooks.find((b) => b.id === readingBook.id) || readingBook;
  }, [readingBook, libraryBooks]);

  const readingPdfTarget = useMemo(
    () => (liveReadingBook ? createPdfBlobUrl(liveReadingBook.pdfUrl) : null),
    [liveReadingBook]
  );

  useEffect(() => {
    return () => {
      if (readingPdfTarget?.revoke) {
        URL.revokeObjectURL(readingPdfTarget.url);
      }
    };
  }, [readingPdfTarget]);

  const [trustRecipient, setTrustRecipient] = useState<TrustBoxRecipient>('psychologist');
  const [trustCategory, setTrustCategory] = useState('Bulling / Tazyiq');
  const [trustSubject, setTrustSubject] = useState('');
  const [trustMessage, setTrustMessage] = useState('');
  const [trustAnonymous, setTrustAnonymous] = useState(true);
  const [submittingTrust, setSubmittingTrust] = useState(false);

  const [redeemingRewardId, setRedeemingRewardId] = useState<string | null>(null);

  // New Ecosystem Modules: Homework, Online Tests, Announcements, Subject Rankings & Certificates
  const [homeworks, setHomeworks] = useState<HomeworkItem[]>([]);
  const [homeworkCompletions, setHomeworkCompletions] = useState<HomeworkCompletion[]>([]);
  const [homeworkFilter, setHomeworkFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [submittingHomework, setSubmittingHomework] = useState<HomeworkItem | null>(null);
  const [hwSubmitNote, setHwSubmitNote] = useState('');
  const [hwQuizAnswers, setHwQuizAnswers] = useState<number[]>([]);
  const [submittingHwBusy, setSubmittingHwBusy] = useState(false);

  const [consultationSlots, setConsultationSlots] = useState<ConsultationSlot[]>([]);
  const [consultationBookings, setConsultationBookings] = useState<ConsultationBooking[]>([]);
  const [consultationSubjectFilter, setConsultationSubjectFilter] = useState('all');
  const [busySlotId, setBusySlotId] = useState<string | null>(null);

  const [rewardItems, setRewardItems] = useState<RewardItem[]>([]);
  const [rewardItemsLoaded, setRewardItemsLoaded] = useState(false);

  const [classStories, setClassStories] = useState<ClassStory[]>([]);
  const [storyReactions, setStoryReactions] = useState<ClassStoryReaction[]>([]);
  const [storyReactionBusyId, setStoryReactionBusyId] = useState<string | null>(null);

  const [onlineTests, setOnlineTests] = useState<OnlineTest[]>([]);
  const [testSubmissions, setTestSubmissions] = useState<OnlineTestSubmission[]>([]);
  const [activeTakingTest, setActiveTakingTest] = useState<OnlineTest | null>(null);
  const [testAnswers, setTestAnswers] = useState<number[]>([]);
  const [submittingTest, setSubmittingTest] = useState(false);
  const [lastTestResult, setLastTestResult] = useState<OnlineTestSubmission | null>(null);

  const [classAnnouncements, setClassAnnouncements] = useState<ClassAnnouncement[]>([]);
  const [selectedSubjectRanking, setSelectedSubjectRanking] = useState<string>('Matematika');

  const [certificates, setCertificates] = useState<StudentCertificate[]>([]);
  const [certTitle, setCertTitle] = useState('');
  const [certSubject, setCertSubject] = useState('Matematika');
  const [certLevel, setCertLevel] = useState<OlympiadLevel>('Tuman');
  const [certPlace, setCertPlace] = useState('1-o‘rin');
  const [certDate, setCertDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [certIssuer, setCertIssuer] = useState('');
  const [certNumber, setCertNumber] = useState('');
  const [savingCert, setSavingCert] = useState(false);
  const [deletingCertId, setDeletingCertId] = useState<string | null>(null);

  const [classChatMessages, setClassChatMessages] = useState<ClassChatMessage[]>([]);
  const [homeroomChatMessages, setHomeroomChatMessages] = useState<HomeroomChatMessage[]>([]);
  const [chatReadStates, setChatReadStates] = useState<ChatReadState[]>([]);

  const [dailyQuestionAnswers, setDailyQuestionAnswers] = useState<DailyQuestionAnswer[]>([]);
  const [certificateAttempts, setCertificateAttempts] = useState<MilliySertifikatAttempt[]>([]);
  const [mentorRequests, setMentorRequests] = useState<MentorRequest[]>([]);
  const [mentorAnswers, setMentorAnswers] = useState<MentorAnswer[]>([]);
  const [newYearGameRewards, setNewYearGameRewards] = useState<NewYearGameReward[]>([]);

  useEffect(() => {
    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(
        doc(db, 'students_roster', profile.uid),
        (snap) => {
          if (snap.exists()) setRoster(snap.data() as StudentRoster);
        },
        (err) => handleFirestoreError(err, OperationType.GET, `students_roster/${profile.uid}`)
      )
    );

    if (profile.classId) {
      unsubs.push(
        onSnapshot(
          doc(db, 'classes', profile.classId),
          (snap) => {
            if (snap.exists()) setSchoolClass(snap.data() as SchoolClass);
          },
          (err) => handleFirestoreError(err, OperationType.GET, `classes/${profile.classId}`)
        )
      );

      unsubs.push(
        onSnapshot(
          query(
            collection(db, 'schedules'),
            where('classId', '==', profile.classId),
            where('isPublished', '==', true)
          ),
          (snap) => {
            const list = snap.docs
              .map((d) => d.data() as ScheduleEntry)
              .filter((s) => s.isPublished)
              .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.lessonOrder - b.lessonOrder);
            setSchedules(list);
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'schedules')
        )
      );
    }

    unsubs.push(
      onSnapshot(
        query(collection(db, 'grades'), where('studentId', '==', profile.uid)),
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
        query(collection(db, 'student_rankings'), where('isActive', '==', true)),
        (snap) => setRankings(snap.docs.map((d) => d.data() as StudentRanking)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'student_rankings')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'events'), where('isPublished', '==', true)),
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
        query(collection(db, 'event_registrations'), where('studentId', '==', profile.uid)),
        (snap) =>
          setMyEventRegs(
            snap.docs
              .map((d) => d.data() as EventRegistration)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'event_registrations')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'attendance'), where('studentId', '==', profile.uid)),
        (snap) =>
          setAttendance(
            snap.docs
              .map((d) => d.data() as AttendanceRecord)
              .sort((a, b) => b.date.localeCompare(a.date) || getMillis(b.updatedAt) - getMillis(a.updatedAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'attendance')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'school_news'), where('isPublished', '==', true)),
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
        query(collection(db, 'behavior_logs'), where('studentId', '==', profile.uid)),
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
        query(collection(db, 'appeals'), where('studentId', '==', profile.uid)),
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
        query(collection(db, 'teachers_public'), where('isActive', '==', true)),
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
        query(collection(db, 'notifications'), where('recipientId', '==', profile.uid)),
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
        query(collection(db, 'library_books'), where('isPublished', '==', true)),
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
        doc(db, 'school_settings', 'main'),
        (snap) => {
          if (snap.exists()) {
            const s = snap.data() as SchoolSettings;
            setLibrarySeeded(Boolean(s.seededClasses?.includes(LIBRARY_BOOKS_SEED_KEY)));
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'school_settings/main')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'library_reads'), where('studentId', '==', profile.uid)),
        (snap) =>
          setLibraryReads(snap.docs.map((d) => d.data() as LibraryReadRecord)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'library_reads')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'library_reservations'), where('studentId', '==', profile.uid)),
        (snap) =>
          setLibraryReservations(snap.docs.map((d) => d.data() as LibraryReservation)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'library_reservations')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'club_enrollments'), where('studentId', '==', profile.uid)),
        (snap) =>
          setClubEnrollments(snap.docs.map((d) => d.data() as ClubEnrollment)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'club_enrollments')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'trust_box_messages'), where('senderUid', '==', profile.uid)),
        (snap) =>
          setTrustMessages(
            snap.docs
              .map((d) => d.data() as TrustBoxMessage)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'trust_box_messages')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'reward_redemptions'), where('studentId', '==', profile.uid)),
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
        query(collection(db, 'homeworks'), where('isPublished', '==', true)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as HomeworkItem)
            .filter((h) => !profile.classId || h.classId === profile.classId)
            .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || getMillis(b.createdAt) - getMillis(a.createdAt));
          setHomeworks(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'homeworks')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'homework_completions'), where('studentId', '==', profile.uid)),
        (snap) => setHomeworkCompletions(snap.docs.map((d) => d.data() as HomeworkCompletion)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'homework_completions')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'online_tests'), where('isPublished', '==', true)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as OnlineTest)
            .filter((t) => !profile.classId || t.classId === profile.classId)
            .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
          setOnlineTests(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'online_tests')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'test_submissions'), where('studentId', '==', profile.uid)),
        (snap) =>
          setTestSubmissions(
            snap.docs
              .map((d) => d.data() as OnlineTestSubmission)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'test_submissions')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'student_certificates'), where('studentId', '==', profile.uid)),
        (snap) =>
          setCertificates(
            snap.docs
              .map((d) => d.data() as StudentCertificate)
              .sort((a, b) => b.issuedDate.localeCompare(a.issuedDate) || getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'student_certificates')
      )
    );

    if (profile.classId) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'class_announcements'), where('classId', '==', profile.classId)),
          (snap) =>
            setClassAnnouncements(
              snap.docs
                .map((d) => d.data() as ClassAnnouncement)
                .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
            ),
          (err) => handleFirestoreError(err, OperationType.LIST, 'class_announcements')
        )
      );
    }

    unsubs.push(
      onSnapshot(
        query(collection(db, 'consultation_slots'), where('isPublished', '==', true)),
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
        query(collection(db, 'consultation_bookings'), where('studentId', '==', profile.uid)),
        (snap) =>
          setConsultationBookings(snap.docs.map((d) => d.data() as ConsultationBooking)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'consultation_bookings')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'reward_items'), where('isActive', '==', true)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as RewardItem)
            .sort((a, b) => a.costCoins - b.costCoins || a.title.localeCompare(b.title));
          setRewardItems(list);
          setRewardItemsLoaded(true);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'reward_items')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'class_stories'),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as ClassStory)
            .filter((s) => s.classId === 'all' || !profile.classId || s.classId === profile.classId)
            .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
          setClassStories(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'class_stories')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'class_story_reactions'), where('userId', '==', profile.uid)),
        (snap) => setStoryReactions(snap.docs.map((d) => d.data() as ClassStoryReaction)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'class_story_reactions')
      )
    );

    if (profile.classId) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'class_chat_messages'), where('classId', '==', profile.classId)),
          (snap) =>
            setClassChatMessages(
              snap.docs
                .map((d) => d.data() as ClassChatMessage)
                .sort((a, b) => getMillis(a.createdAt) - getMillis(b.createdAt))
            ),
          (err) => handleFirestoreError(err, OperationType.LIST, 'class_chat_messages')
        )
      );
    }

    unsubs.push(
      onSnapshot(
        query(collection(db, 'homeroom_chat_messages'), where('studentId', '==', profile.uid)),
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
        query(collection(db, 'daily_question_answers'), where('coinsEarned', '>=', 0), limit(300)),
        (snap) => setDailyQuestionAnswers(snap.docs.map((d) => d.data() as DailyQuestionAnswer)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'daily_question_answers')
      )
    );

    unsubs.push(
      onSnapshot(
        query(
          collection(db, 'certificate_attempts'),
          where('studentId', '==', profile.uid),
          limit(100)
        ),
        (snap) =>
          setCertificateAttempts(
            snap.docs
              .map((d) => d.data() as MilliySertifikatAttempt)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'certificate_attempts')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'mentor_requests'), where('answersCount', '>=', 0), limit(100)),
        (snap) =>
          setMentorRequests(
            snap.docs
              .map((d) => d.data() as MentorRequest)
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'mentor_requests')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'mentor_answers'), where('coinsAwarded', '>=', 0), limit(300)),
        (snap) =>
          setMentorAnswers(
            snap.docs
              .map((d) => d.data() as MentorAnswer)
              .sort((a, b) => getMillis(a.createdAt) - getMillis(b.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'mentor_answers')
      )
    );

    unsubs.push(
      onSnapshot(
        query(
          collection(db, 'new_year_game_rewards'),
          where('studentId', '==', profile.uid),
          limit(50)
        ),
        (snap) =>
          setNewYearGameRewards(
            snap.docs
              .map((d) => d.data() as NewYearGameReward)
              .sort((a, b) => (b.completedAtMs || 0) - (a.completedAtMs || 0))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'new_year_game_rewards')
      )
    );

    return () => unsubs.forEach((u) => u());
  }, [profile.uid, profile.classId]);

  // Keep selectedEvent synchronized with live Firestore updates
  const liveSelectedEvent = useMemo(() => {
    if (!selectedEvent) return null;
    return events.find((e) => e.id === selectedEvent.id) || selectedEvent;
  }, [selectedEvent, events]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const unreadChatCount = useMemo(() => {
    const readMap = new Map<string, number>();
    for (const st of chatReadStates) {
      readMap.set(st.channelKey, getMillis(st.lastReadAt) || getMillis(st.updatedAt));
    }

    const activeClassId = schoolClass?.id || profile.classId || '';
    const homeroomTeacherId = schoolClass?.homeroomTeacherId || '';
    const homeroomKey = activeClassId ? `homeroom_${activeClassId}_${profile.uid}`.slice(0, 80) : '';
    const classKey = activeClassId ? `class_${activeClassId}`.slice(0, 80) : '';
    const trustKey = `trust_${profile.uid}`.slice(0, 80);

    const homeroomRead = homeroomKey ? readMap.get(homeroomKey) || 0 : 0;
    const classRead = classKey ? readMap.get(classKey) || 0 : 0;
    const trustRead = readMap.get(trustKey) || 0;

    const unreadHomeroom = homeroomTeacherId
      ? homeroomChatMessages.filter(
          (m) =>
            m.teacherId === homeroomTeacherId &&
            (!activeClassId || m.classId === activeClassId) &&
            m.senderId !== profile.uid &&
            getMillis(m.createdAt) > homeroomRead
        ).length
      : 0;

    const unreadClass = activeClassId
      ? classChatMessages.filter(
          (m) => m.senderId !== profile.uid && getMillis(m.createdAt) > classRead
        ).length
      : 0;

    const unreadTrust = trustMessages.filter(
      (m) => Boolean(m.replyText?.trim()) && getMillis(m.updatedAt) > trustRead
    ).length;

    return unreadHomeroom + unreadClass + unreadTrust;
  }, [
    chatReadStates,
    schoolClass?.id,
    schoolClass?.homeroomTeacherId,
    profile.classId,
    profile.uid,
    homeroomChatMessages,
    classChatMessages,
    trustMessages,
  ]);

  // Grades & Subject averages
  const avgNumeric = useMemo(() => {
    if (grades.length === 0) return 0;
    const sum = grades.reduce((acc, g) => acc + g.score, 0);
    return Math.round((sum / grades.length) * 100) / 100;
  }, [grades]);

  const avgScoreFormatted = useMemo(
    () => (grades.length === 0 ? '0.00' : avgNumeric.toFixed(2)),
    [grades.length, avgNumeric]
  );

  const subjectSummaries = useMemo(() => {
    const map = new Map<string, { sum: number; count: number; lastScore: number }>();
    for (const g of grades) {
      const prev = map.get(g.subject);
      if (!prev) {
        map.set(g.subject, { sum: g.score, count: 1, lastScore: g.score });
      } else {
        map.set(g.subject, { sum: prev.sum + g.score, count: prev.count + 1, lastScore: prev.lastScore });
      }
    }
    return Array.from(map.entries())
      .map(([subject, stat]) => ({
        subject,
        avg: Number((stat.sum / stat.count).toFixed(2)),
        count: stat.count,
        lastScore: stat.lastScore,
      }))
      .sort((a, b) => b.avg - a.avg || a.subject.localeCompare(b.subject));
  }, [grades]);

  // Live Rankings (Class & School)
  const effectiveRankings = useMemo(() => {
    const map = new Map<string, StudentRanking>();
    for (const r of rankings) {
      map.set(r.studentId, r);
    }
    const localSum = grades.reduce((acc, g) => acc + g.score, 0);
    const localCount = grades.length;
    const existingSelf = map.get(profile.uid);
    if (!existingSelf || existingSelf.gradesCount !== localCount) {
      map.set(profile.uid, {
        studentId: profile.uid,
        firstName: profile.firstName,
        lastName: profile.lastName,
        classId: profile.classId || '',
        className: schoolClass?.name || profile.className || '',
        averageScore: avgNumeric,
        totalScoreSum: localSum,
        gradesCount: localCount,
        isActive: true,
      });
    }
    return Array.from(map.values()).sort(
      (a, b) =>
        b.averageScore - a.averageScore ||
        b.gradesCount - a.gradesCount ||
        a.lastName.localeCompare(b.lastName) ||
        a.firstName.localeCompare(b.firstName)
    );
  }, [rankings, grades, avgNumeric, profile, schoolClass?.name]);

  const classRankings = useMemo(
    () => effectiveRankings.filter((r) => profile.classId && r.classId === profile.classId),
    [effectiveRankings, profile.classId]
  );

  const myClassRankIdx = useMemo(
    () => classRankings.findIndex((r) => r.studentId === profile.uid),
    [classRankings, profile.uid]
  );

  const mySchoolRankIdx = useMemo(
    () => effectiveRankings.findIndex((r) => r.studentId === profile.uid),
    [effectiveRankings, profile.uid]
  );

  // Today's lessons
  const todayJsDay = new Date().getDay();
  const isSundayToday = todayJsDay === 0;
  const todaySchedules = useMemo(() => {
    if (todayJsDay === 0) return [];
    return schedules.filter((s) => s.dayOfWeek === todayJsDay);
  }, [schedules, todayJsDay]);

  // Attendance counts
  const attendanceStats = useMemo(() => {
    let present = 0;
    let absent = 0;
    let excused = 0;
    for (const a of attendance) {
      if (a.status === 'present') present += 1;
      else if (a.status === 'absent') absent += 1;
      else if (a.status === 'excused') excused += 1;
    }
    const total = present + absent + excused;
    const rate = total > 0 ? Math.round(((present + excused) / total) * 100) : 100;
    return { present, absent, excused, total, rate };
  }, [attendance]);

  // Current week (Monday–Saturday) attendance breakdown
  const weeklyAttendanceDays = useMemo(() => {
    const now = new Date();
    const jsDay = now.getDay(); // 0 = Sunday
    const diffToMonday = jsDay === 0 ? -6 : 1 - jsDay;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diffToMonday);
    const shortNames = ['Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan'];

    return shortNames.map((shortLabel, idx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + idx);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const isoDate = `${yyyy}-${mm}-${dd}`;
      const dayRecords = attendance.filter((a) => a.date === isoDate);
      let status: 'present' | 'absent' | 'excused' | 'none' = 'none';
      if (dayRecords.some((r) => r.status === 'absent')) status = 'absent';
      else if (dayRecords.some((r) => r.status === 'excused')) status = 'excused';
      else if (dayRecords.some((r) => r.status === 'present')) status = 'present';
      return {
        shortLabel,
        dateLabel: `${dd}.${mm}`,
        isoDate,
        status,
      };
    });
  }, [attendance]);

  const filteredAttendance = useMemo(() => {
    if (attendanceFilter === 'all') return attendance;
    return attendance.filter((a) => a.status === attendanceFilter);
  }, [attendance, attendanceFilter]);

  const gradeSubjects = useMemo(
    () => Array.from(new Set(grades.map((g) => g.subject))).sort(),
    [grades]
  );

  const filteredGrades = useMemo(() => {
    if (gradeSubjectFilter === 'all') return grades;
    return grades.filter((g) => g.subject === gradeSubjectFilter);
  }, [grades, gradeSubjectFilter]);

  const registeredEventIds = useMemo(
    () => new Set(myEventRegs.map((r) => r.eventId)),
    [myEventRegs]
  );

  const filteredEvents = useMemo(() => {
    const q = eventSearch.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (ev) =>
        ev.title.toLowerCase().includes(q) ||
        ev.location.toLowerCase().includes(q) ||
        ev.description.toLowerCase().includes(q)
    );
  }, [events, eventSearch]);

  const newsCategories = useMemo(
    () => Array.from(new Set(schoolNews.map((n) => n.category).filter(Boolean))),
    [schoolNews]
  );

  const filteredNews = useMemo(() => {
    if (newsCategoryFilter === 'all') return schoolNews;
    return schoolNews.filter((n) => n.category === newsCategoryFilter);
  }, [schoolNews, newsCategoryFilter]);

  const filteredTeachers = useMemo(() => {
    const q = teacherSearch.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        `${t.firstName} ${t.lastName}`.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        (t.telegram || '').toLowerCase().includes(q)
    );
  }, [teachers, teacherSearch]);

  const redFlagsCount = useMemo(
    () =>
      roster?.activeRedFlags ??
      behaviors.filter((b) => b.severity === 'red_flag' && b.status !== 'resolved').length,
    [roster, behaviors]
  );

  const readBookIds = useMemo(() => new Set(libraryReads.map((r) => r.bookId)), [libraryReads]);
  const enrolledClubIds = useMemo(() => new Set(clubEnrollments.map((c) => c.clubId)), [clubEnrollments]);

  const activeReservationByBookId = useMemo(() => {
    const map = new Map<string, LibraryReservation>();
    for (const r of libraryReservations) {
      if (r.status === 'reserved') map.set(r.bookId, r);
    }
    return map;
  }, [libraryReservations]);

  const effectiveBooks = useMemo(
    () => (libraryBooks.length > 0 || librarySeeded ? libraryBooks : LIBRARY_BOOKS),
    [libraryBooks, librarySeeded]
  );

  const getEffectiveLessonHomework = (lesson: ScheduleEntry): string => {
    if (lesson.homework && lesson.homework.trim()) return lesson.homework.trim();
    const subjLower = lesson.subject.trim().toLowerCase();
    const matched = homeworks.find(
      (h) =>
        h.classId === lesson.classId &&
        h.subject.trim().toLowerCase() === subjLower &&
        (!h.lessonOrder || h.lessonOrder === lesson.lessonOrder)
    );
    if (!matched) return '';
    return matched.description || matched.title;
  };

  const openBookReaderModal = (book: LibraryBook) => {
    setReadingBook(book);
    setShowBookQuiz(false);
    setBookQuizAnswers([-1, -1, -1]);
    setBookQuizResult(null);
  };

  const handleToggleBookReservation = async (book: LibraryBook) => {
    const myRes = activeReservationByBookId.get(book.id);
    setBusyBookReserveId(book.id);
    try {
      if (myRes) {
        await cancelLibraryReservationByStudent({
          student: profile,
          bookId: book.id,
          bookTitle: book.title,
        });
        setFeedbackMsg(`«${book.title}» kitobi uchun bron bekor qilindi.`);
      } else {
        await reserveLibraryBookByStudent({
          student: profile,
          book,
        });
        setFeedbackMsg(
          `«${book.title}» maktab kutubxonasidan band qilindi (Kutubxonadan olishingiz mumkin).`
        );
      }
      setTimeout(() => setFeedbackMsg(null), 5000);
    } catch (err) {
      setFeedbackMsg(formatFirestoreErrorUz(err, 'Kitobni band qilishda xatolik yuz berdi.'));
      setTimeout(() => setFeedbackMsg(null), 5000);
    } finally {
      setBusyBookReserveId(null);
    }
  };

  const handleSubmitBookQuiz = async () => {
    if (!liveReadingBook) return;
    const questions = getBookMiniQuiz(liveReadingBook);
    if (bookQuizAnswers.slice(0, questions.length).some((ans) => ans < 0)) {
      return;
    }
    let correct = 0;
    questions.forEach((q, idx) => {
      if (bookQuizAnswers[idx] === q.correctIndex) correct += 1;
    });
    const passed = correct >= 2;
    setSubmittingBookQuiz(true);
    try {
      let awarded = false;
      if (passed) {
        awarded = await recordLibraryBookRead({
          student: profile,
          book: liveReadingBook,
          quizScore: correct,
        });
        if (awarded) {
          setFeedbackMsg(
            `«${liveReadingBook.title}» kitobi bo‘yicha tekshiruvdan muvaffaqiyatli o‘tdingiz (+15 IDUM Coin).`
          );
          setTimeout(() => setFeedbackMsg(null), 6000);
        }
      }
      setBookQuizResult({ score: correct, passed, awarded });
    } catch (err) {
      setFeedbackMsg(formatFirestoreErrorUz(err, 'Natijani saqlashda xatolik yuz berdi.'));
      setTimeout(() => setFeedbackMsg(null), 5000);
    } finally {
      setSubmittingBookQuiz(false);
    }
  };

  const filteredBooks = useMemo(() => {
    const q = librarySearch.trim().toLowerCase();
    return effectiveBooks.filter((b) => {
      if (libraryCategory !== 'all' && b.category !== libraryCategory) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.subject.toLowerCase().includes(q) ||
        b.gradeLabel.toLowerCase().includes(q)
      );
    });
  }, [effectiveBooks, libraryCategory, librarySearch]);

  const studentBadges = useMemo(() => {
    const isTopScholar = avgNumeric >= 4.5 && grades.length >= 3;
    const isPerfectAttendance = attendance.length > 0 && attendanceStats.absent === 0;
    const isOlympiadHero =
      myEventRegs.length >= 1 || enrolledClubIds.has('club_matematika_olimpiada');
    const isActiveReader = libraryReads.length >= 2;
    const acceptedMentorCount = mentorAnswers.filter(
      (a) => a.mentorId === profile.uid && a.isAccepted
    ).length;
    return [
      {
        id: 'badge_scholar',
        title: 'Hafta a’lochisi',
        description: 'O‘rtacha ball 4.50+ va kamida 3 ta baho olgan o‘quvchilar uchun',
        earned: isTopScholar,
        progress: `${avgScoreFormatted} / 4.50`,
      },
      {
        id: 'badge_attendance',
        title: '100% davomat egasi',
        description: 'Birorta ham sababsiz dars qoldirmagan intizomli o‘quvchilar uchun',
        earned: isPerfectAttendance,
        progress: attendance.length > 0 ? `${attendanceStats.rate}% davomat` : 'Davomat kutilmoqda',
      },
      {
        id: 'badge_olympiad',
        title: 'Olimpiada qahramoni',
        description: 'Maktab tadbiri/olimpiadasi yoki olimpiada to‘garagida qatnashganlar uchun',
        earned: isOlympiadHero,
        progress: `${myEventRegs.length} ta tadbir`,
      },
      {
        id: 'badge_reader',
        title: 'Faol kitobxon',
        description: 'E-Kutubxonada kamida 2 ta darslik yoki badiiy kitob o‘qiganlar uchun',
        earned: isActiveReader,
        progress: `${libraryReads.length} / 2 kitob`,
      },
      {
        id: 'badge_mentor',
        title: 'Mentor',
        description: 'Yordam markazida tengdoshiga foydali yechim tushuntirib, tasdiq olganlar uchun',
        earned: acceptedMentorCount >= 1,
        progress: `${acceptedMentorCount} / 1 foydali yordam`,
      },
    ];
  }, [avgNumeric, avgScoreFormatted, grades.length, attendance.length, attendanceStats.absent, attendanceStats.rate, myEventRegs.length, enrolledClubIds, libraryReads.length, mentorAnswers, profile.uid]);

  const homeworkCompletionById = useMemo(() => {
    const map = new Map<string, HomeworkCompletion>();
    for (const c of homeworkCompletions) {
      map.set(c.homeworkId, c);
    }
    return map;
  }, [homeworkCompletions]);

  const getHomeworkStatus = (hw: HomeworkItem): 'pending' | 'submitted' | 'approved' | 'revision_requested' => {
    const comp = homeworkCompletionById.get(hw.id);
    if (!comp) return 'pending';
    if (comp.status === 'approved' || (!comp.status && comp.completed)) return 'approved';
    if (comp.status === 'submitted') return 'submitted';
    if (comp.status === 'revision_requested') return 'revision_requested';
    return 'pending';
  };

  const getEffectiveLessonHomeworkItem = (lesson: ScheduleEntry): HomeworkItem | null => {
    const subjLower = lesson.subject.trim().toLowerCase();
    return (
      homeworks.find(
        (h) =>
          h.classId === lesson.classId &&
          h.subject.trim().toLowerCase() === subjLower &&
          (!h.lessonOrder || h.lessonOrder === lesson.lessonOrder)
      ) || null
    );
  };

  const openHomeworkSubmitModal = (hw: HomeworkItem) => {
    const existing = homeworkCompletionById.get(hw.id);
    setSubmittingHomework(hw);
    setHwSubmitNote(existing?.note || '');
    if (hw.questions && hw.questions.length >= 3) {
      setHwQuizAnswers(
        existing?.selectedAnswers && existing.selectedAnswers.length === hw.questions.length
          ? existing.selectedAnswers.slice()
          : hw.questions.map(() => -1)
      );
    } else {
      setHwQuizAnswers([]);
    }
  };

  const handleToggleStoryReaction = async (story: ClassStory, type: ClassStoryReactionType) => {
    const key = `${story.id}_${type}`;
    if (storyReactionBusyId === key) return;
    setStoryReactionBusyId(key);
    try {
      await toggleClassStoryReaction({ user: profile, story, reaction: type });
    } catch (err) {
      setFeedbackMsg(formatFirestoreErrorUz(err, 'Reaksiya yuborishda xatolik.'));
      setTimeout(() => setFeedbackMsg(null), 4000);
    } finally {
      setStoryReactionBusyId(null);
    }
  };

  const handleToggleConsultationBooking = async (slot: ConsultationSlot) => {
    const myBooking = consultationBookings.find((b) => b.slotId === slot.id && b.status === 'booked');
    setBusySlotId(slot.id);
    try {
      if (myBooking) {
        await cancelConsultationBookingByStudent({ student: profile, slotId: slot.id });
        setFeedbackMsg(`«${slot.subject}» qo‘shimcha darsi uchun yozilish bekor qilindi.`);
      } else {
        await bookConsultationSlotByStudent({ student: profile, slotId: slot.id });
        setFeedbackMsg(
          `${slot.date} kuni soat ${slot.startTime} dagi «${slot.subject}» qo‘shimcha darsiga muvaffaqiyatli yozildingiz (${formatRoomLabel(
            slot.room
          )}).`
        );
      }
      setTimeout(() => setFeedbackMsg(null), 5000);
    } catch (err) {
      setFeedbackMsg(formatFirestoreErrorUz(err, 'Band qilishda xatolik yuz berdi.'));
      setTimeout(() => setFeedbackMsg(null), 5000);
    } finally {
      setBusySlotId(null);
    }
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

  const pendingHomeworkCount = useMemo(
    () => homeworks.filter((h) => !completedHomeworkIds.has(h.id)).length,
    [homeworks, completedHomeworkIds]
  );

  const filteredHomeworks = useMemo(() => {
    if (homeworkFilter === 'pending') {
      return homeworks.filter((h) => !completedHomeworkIds.has(h.id));
    }
    if (homeworkFilter === 'completed') {
      return homeworks.filter((h) => completedHomeworkIds.has(h.id));
    }
    return homeworks;
  }, [homeworks, homeworkFilter, completedHomeworkIds]);

  const submissionByTestId = useMemo(() => {
    const map = new Map<string, OnlineTestSubmission>();
    for (const s of testSubmissions) {
      map.set(s.testId, s);
    }
    return map;
  }, [testSubmissions]);

  const pendingTestsCount = useMemo(
    () => onlineTests.filter((t) => !submissionByTestId.has(t.id)).length,
    [onlineTests, submissionByTestId]
  );

  // Kunlik / Haftalik Streak (5 kun ketma-ket 100% faollik -> +25 Bonus IDUM Coin)
  const streakSummary = useMemo(() => {
    const activeDateSet = new Set<string>();
    const absentDateSet = new Set<string>();

    for (const a of attendance) {
      if (a.status === 'absent') {
        absentDateSet.add(a.date);
      } else if (a.status === 'present' || a.status === 'excused') {
        activeDateSet.add(a.date);
      }
    }
    for (const g of grades) {
      if (g.date && g.score > 0 && !absentDateSet.has(g.date)) {
        activeDateSet.add(g.date);
      }
    }
    for (const c of homeworkCompletions) {
      if (c.status === 'approved' || c.status === 'submitted' || c.completed) {
        const ms = getMillis(c.updatedAt || c.createdAt);
        if (ms > 0) {
          const iso = new Date(ms).toISOString().slice(0, 10);
          if (!absentDateSet.has(iso)) activeDateSet.add(iso);
        }
      }
    }

    const allDates = Array.from(new Set([...activeDateSet, ...absentDateSet])).sort((a, b) =>
      a.localeCompare(b)
    );
    let currentStreak = 0;
    let bestStreak = 0;
    for (const d of allDates) {
      if (absentDateSet.has(d)) {
        currentStreak = 0;
      } else if (activeDateSet.has(d)) {
        currentStreak += 1;
        if (currentStreak > bestStreak) bestStreak = currentStreak;
      }
    }

    const fiveDayMilestones = Math.floor(bestStreak / 5);
    const bonusCoins = fiveDayMilestones * 25;
    const cycleProgress = currentStreak === 0 ? 0 : currentStreak % 5 === 0 ? 5 : currentStreak % 5;

    return {
      currentStreak,
      bestStreak,
      fiveDayMilestones,
      bonusCoins,
      cycleProgress,
    };
  }, [attendance, grades, homeworkCompletions]);

  const effectiveRewardItems = useMemo(
    () => (rewardItems.length > 0 || rewardItemsLoaded ? rewardItems : REWARD_ITEMS),
    [rewardItems, rewardItemsLoaded]
  );

  const myBookedSlotIds = useMemo(
    () => new Set(consultationBookings.filter((b) => b.status === 'booked').map((b) => b.slotId)),
    [consultationBookings]
  );

  const reactionByStoryId = useMemo(() => {
    const map = new Map<string, ClassStoryReaction>();
    for (const r of storyReactions) {
      map.set(r.storyId, r);
    }
    return map;
  }, [storyReactions]);

  // Goal Tracker & Rank Calculator
  const goalAdvisor = useMemo(() => {
    const subjectGoals = subjectSummaries.map((item) => {
      const subGrades = grades.filter((g) => g.subject === item.subject);
      const sum = subGrades.reduce((acc, g) => acc + g.score, 0);
      const count = subGrades.length;
      const neededFivesFor5 =
        item.avg >= 4.5 ? 0 : Math.max(1, Math.ceil((4.5 * count - sum) / 0.5));
      const neededFivesFor4 =
        item.avg >= 3.5 ? 0 : Math.max(1, Math.ceil((3.5 * count - sum) / 1.5));
      const quarterlyForecast =
        item.avg >= 4.5 ? 5 : item.avg >= 3.5 ? 4 : item.avg >= 2.5 ? 3 : 2;
      return {
        subject: item.subject,
        avg: item.avg,
        count,
        quarterlyForecast,
        neededFivesFor5,
        neededFivesFor4,
      };
    });

    const totalSum = grades.reduce((acc, g) => acc + g.score, 0);
    const totalCount = grades.length;
    const topClassmate = classRankings[0] || null;
    let rankAdvice = '';
    let targetAvgToRank1 = 5.0;
    let isClassLeader = false;
    let fivesNeededForRank1 = 0;

    if (!topClassmate || totalCount === 0) {
      rankAdvice =
        'Sinfdagi #1 o‘rin kalkulyatori baholaringiz kiritilgach avtomatik hisoblanadi.';
    } else if (topClassmate.studentId === profile.uid) {
      isClassLeader = true;
      targetAvgToRank1 = avgNumeric;
      rankAdvice = `Siz hozirda ${schoolClass?.name || profile.className || 'sinf'}da #1 o‘rindasiz (${avgNumeric.toFixed(2)} ball).`;
    } else {
      const topAvg = topClassmate.averageScore;
      targetAvgToRank1 = topAvg >= 5 ? 5.0 : Math.min(5.0, Number((topAvg + 0.01).toFixed(2)));
      if (topAvg >= 5) {
        fivesNeededForRank1 = Math.max(1, Math.ceil((4.95 * totalCount - totalSum) / 0.05));
        rankAdvice = `Sinfda #1 o‘ringa chiqish uchun o‘rtacha ballingizni ${targetAvgToRank1.toFixed(2)} ga ko‘taring.`;
      } else {
        fivesNeededForRank1 = Math.max(
          1,
          Math.ceil((targetAvgToRank1 * totalCount - totalSum) / Math.max(0.01, 5 - targetAvgToRank1))
        );
        rankAdvice = `Sinfda #1 o‘ringa chiqish uchun o‘rtacha ballingizni ${targetAvgToRank1.toFixed(2)} ga ko‘taring (yana ${fivesNeededForRank1} ta 5 ball).`;
      }
    }

    return {
      subjectGoals,
      isClassLeader,
      targetAvgToRank1,
      fivesNeededForRank1,
      topClassmateName: topClassmate ? `${topClassmate.lastName} ${topClassmate.firstName}` : '',
      topClassmateAvg: topClassmate?.averageScore ?? 0,
      rankAdvice,
    };
  }, [subjectSummaries, grades, classRankings, profile.uid, profile.className, avgNumeric, schoolClass?.name]);

  // Subject-specific Top-10 rankings
  const availableRankingSubjects = useMemo(() => {
    const base = ['Matematika', 'Informatika', 'Fizika', 'Ingliz tili'];
    const set = new Set<string>(base);
    for (const r of effectiveRankings) {
      if (r.subjectStats) {
        Object.keys(r.subjectStats).forEach((sub) => {
          if ((r.subjectStats?.[sub]?.count || 0) > 0) set.add(sub);
        });
      }
    }
    for (const g of grades) {
      set.add(g.subject);
    }
    return Array.from(set);
  }, [effectiveRankings, grades]);

  const subjectTop10Rankings = useMemo(() => {
    const entries: Array<{
      studentId: string;
      firstName: string;
      lastName: string;
      className: string;
      classId: string;
      avg: number;
      count: number;
    }> = [];

    for (const r of effectiveRankings) {
      const stat = r.subjectStats?.[selectedSubjectRanking];
      if (stat && stat.count > 0) {
        entries.push({
          studentId: r.studentId,
          firstName: r.firstName,
          lastName: r.lastName,
          className: r.className,
          classId: r.classId,
          avg: stat.avg,
          count: stat.count,
        });
      } else if (r.studentId === profile.uid) {
        const ownSubGrades = grades.filter((g) => g.subject === selectedSubjectRanking);
        if (ownSubGrades.length > 0) {
          const sum = ownSubGrades.reduce((acc, g) => acc + g.score, 0);
          entries.push({
            studentId: r.studentId,
            firstName: r.firstName,
            lastName: r.lastName,
            className: r.className,
            classId: r.classId,
            avg: Number((sum / ownSubGrades.length).toFixed(2)),
            count: ownSubGrades.length,
          });
        }
      }
    }

    return entries
      .sort(
        (a, b) =>
          b.avg - a.avg ||
          b.count - a.count ||
          a.lastName.localeCompare(b.lastName)
      )
      .slice(0, 10);
  }, [effectiveRankings, selectedSubjectRanking, profile.uid, grades]);

  const openMentorRequestsCount = useMemo(
    () => mentorRequests.filter((r) => r.status !== 'resolved' && r.requesterId !== profile.uid).length,
    [mentorRequests, profile.uid]
  );

  const idumCoinSummary = useMemo(() => {
    const fiveCount = grades.filter((g) => g.score === 5).length;
    const fromGrades = fiveCount * 10;
    const fromTests = testSubmissions.reduce((acc, s) => acc + (s.coinsEarned || 0), 0);
    const fromHomeworks = homeworkCompletions.reduce((acc, c) => acc + (c.coinsAwarded || 0), 0);
    const fromEvents = myEventRegs.length * 25;
    const fromLibrary = libraryReads.length * 15;
    const fromClubs = clubEnrollments.length * 20;
    const fromDailyQuestions = dailyQuestionAnswers
      .filter((a) => a.studentId === profile.uid)
      .reduce((acc, a) => acc + (a.coinsEarned || 0), 0);
    const fromMentoring = mentorAnswers
      .filter((a) => a.mentorId === profile.uid && a.isAccepted)
      .reduce((acc, a) => acc + (a.coinsAwarded || 0), 0);
    const earnedBadgesCount = studentBadges.filter((b) => b.earned).length;
    const fromBadges = earnedBadgesCount * 50;
    const fromStreak = streakSummary.bonusCoins;
    const fromWinterGame = newYearGameRewards.reduce((acc, r) => acc + (r.coinsEarned || 0), 0);
    const totalEarned =
      fromGrades +
      fromTests +
      fromHomeworks +
      fromEvents +
      fromLibrary +
      fromClubs +
      fromDailyQuestions +
      fromMentoring +
      fromBadges +
      fromStreak +
      fromWinterGame;
    const spent = rewardRedemptions
      .filter((r) => r.status !== 'cancelled')
      .reduce((acc, r) => acc + r.costCoins, 0);
    return {
      fiveCount,
      fromGrades,
      fromTests,
      fromHomeworks,
      fromEvents,
      fromLibrary,
      fromClubs,
      fromDailyQuestions,
      fromMentoring,
      earnedBadgesCount,
      fromBadges,
      fromStreak,
      fromWinterGame,
      winterGamesCount: newYearGameRewards.length,
      totalEarned,
      spent,
      available: Math.max(0, totalEarned - spent),
    };
  }, [
    grades,
    testSubmissions,
    homeworkCompletions,
    myEventRegs.length,
    libraryReads.length,
    clubEnrollments.length,
    dailyQuestionAnswers,
    mentorAnswers,
    profile.uid,
    studentBadges,
    streakSummary.bonusCoins,
    newYearGameRewards,
    rewardRedemptions,
  ]);

  // Sidebar menu items
  const navItems: NavItem[] = [
    { id: 'overview', label: 'Bosh sahifa', icon: Home },
    { id: 'schedule', label: 'Dars jadvali', icon: Calendar },
    { id: 'grades', label: 'Baholar', icon: BookOpen },
    {
      id: 'homework',
      label: 'Uyga vazifalar',
      icon: ClipboardList,
      badgeCount: pendingHomeworkCount > 0 ? pendingHomeworkCount : undefined,
    },
    {
      id: 'tests',
      label: 'Onlayn testlar',
      icon: CheckSquare,
      badgeCount: pendingTestsCount > 0 ? pendingTestsCount : undefined,
    },
    { id: 'milliy_sertifikat', label: 'Milliy sertifikat', icon: GraduationCap },
    {
      id: 'mentoring',
      label: 'Yordam markazi',
      icon: HelpCircle,
      badgeCount: openMentorRequestsCount > 0 ? openMentorRequestsCount : undefined,
    },
    {
      id: 'consultations',
      label: 'Qo‘shimcha darslar',
      icon: CalendarPlus,
      badgeCount: myBookedSlotIds.size > 0 ? myBookedSlotIds.size : undefined,
    },
    { id: 'events', label: 'Tadbirlar', icon: Sparkles },
    { id: 'attendance', label: 'Davomat', icon: CalendarCheck },
    { id: 'news', label: 'Maktab yangiliklari', icon: Newspaper },
    { id: 'library', label: 'E-Kutubxona', icon: Library },
    { id: 'clubs', label: 'To‘garaklar', icon: Compass },
    { id: 'trust_box', label: 'Ishonch qutisi', icon: Lock },
    {
      id: 'achievements',
      label: 'Yutuqlar va Coin',
      icon: Coins,
      badgeCount: idumCoinSummary.available > 0 ? idumCoinSummary.available : undefined,
    },
    { id: 'profile', label: 'Profil', icon: UserIcon, badgeCount: unreadCount },
    { id: 'logout', label: 'Chiqish', icon: LogOut },
  ];

  const handleNavSelect = (id: string) => {
    if (id === 'logout') {
      signOutAccount();
      return;
    }
    setActiveTab(id);
  };

  const openEventDrawer = (ev: SchoolEvent) => {
    setEventActionError(null);
    setSelectedEvent(ev);
  };

  const handleRegisterForEvent = async (ev: SchoolEvent) => {
    if (registeredEventIds.has(ev.id) || registeringEventId === ev.id) {
      return;
    }
    setEventActionError(null);
    setRegisteringEventId(ev.id);
    try {
      await registerStudentForEvent({
        student: profile,
        eventId: ev.id,
      });
      setFeedbackMsg(`Siz «${ev.title}» tadbiriga muvaffaqiyatli ro‘yxatdan o‘tdingiz.`);
      setTimeout(() => setFeedbackMsg(null), 5000);
    } catch (err) {
      setEventActionError(
        formatFirestoreErrorUz(err, 'Tadbirga yozilishda xatolik yuz berdi.')
      );
    } finally {
      setRegisteringEventId(null);
    }
  };

  const handleSubmitAppeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appealTarget || appealReason.trim().length < 3) return;
    setSubmittingAppeal(true);
    try {
      await submitAppealByStudent({
        student: profile,
        targetType: appealTarget.type,
        targetId: appealTarget.id,
        targetSummary: appealTarget.summary,
        teacherId: appealTarget.teacherId,
        teacherName: appealTarget.teacherName,
        reason: appealReason.trim(),
      });
      setAppealTarget(null);
      setAppealReason('');
      setFeedbackMsg("E'tirozingiz o'qituvchiga muvaffaqiyatli yuborildi.");
      setTimeout(() => setFeedbackMsg(null), 5000);
    } finally {
      setSubmittingAppeal(false);
    }
  };

  const formatTelegramUrl = (handle?: string) => {
    if (!handle) return null;
    const clean = handle.replace(/^@/, '').trim();
    if (!clean) return null;
    return clean.startsWith('http') ? clean : `https://t.me/${clean}`;
  };

  const classLabel = schoolClass?.name || profile.className || 'Belgilanmagan';

  return (
    <Layout
      themeVariant="student"
      profile={profile}
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={handleNavSelect}
      onSignOut={() => signOutAccount()}
      unreadNotificationsCount={unreadCount}
      onNotificationBellClick={() => {
        setActiveTab('profile');
        setProfileSubTab('notifications');
      }}
      unreadChatCount={unreadChatCount}
      onChatClick={() => setChatDrawerOpen((prev) => !prev)}
      isChatActive={chatDrawerOpen}
      onProfileClick={() => {
        setActiveTab('profile');
        setProfileSubTab('info');
      }}
    >
      {feedbackMsg && (
        <div className="mb-5 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="font-medium">{feedbackMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            className="text-emerald-700 hover:text-emerald-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 1: BOSH SAHIFA (INTER NATION INSPIRED STUDENT HOME)   */}
      {/* ========================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* JONLI DARS TAYMERI VIDJETI */}
          <LiveLessonTimerBanner
            schedules={schedules}
            role="student"
            onActionClick={() => setActiveTab('schedule')}
            actionLabel="Dars jadvali"
          />

          {/* Student Hero Banner Card */}
          <section
            className={`relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0A1E3D] via-[#0F2A54] to-[#133568] text-white p-6 sm:p-7 shadow-sm border transition-colors ${
              newYearMode
                ? 'border-[#93C5FD]/45 shadow-[0_10px_28px_rgba(147,197,253,0.14)]'
                : 'border-[#1E3A6E]/50'
            }`}
          >
            {newYearMode && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-10 -right-10 w-44 h-44 rounded-full bg-radial from-sky-300/15 via-transparent to-transparent"
              />
            )}
            <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-[#F2BA1D] flex items-center gap-1.5">
                  {newYearMode && <Snowflake className="w-3.5 h-3.5 text-sky-200 shrink-0" />}
                  <span>{formatTodayUzbek()}</span>
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Xush kelibsiz, {profile.firstName} {profile.lastName}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-sm text-slate-200 pt-0.5">
                  <span>{classLabel} sinf</span>
                  {roster?.orderNumber !== undefined && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">Ro‘yxat № {roster.orderNumber}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>Sinf rahbari: {schoolClass?.homeroomTeacherName || 'Belgilanmagan'}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
                <div
                  className={`rounded-xl bg-white/10 border px-4 py-3 text-center ${
                    newYearMode ? 'border-sky-200/30' : 'border-white/15'
                  }`}
                >
                  <p className="text-[11px] text-slate-200">O‘rtacha ball</p>
                  <p className="font-mono-num text-xl sm:text-2xl font-bold text-[#F2BA1D] mt-0.5">
                    {avgScoreFormatted}
                  </p>
                </div>
                <div
                  className={`rounded-xl bg-white/10 border px-4 py-3 text-center ${
                    newYearMode ? 'border-sky-200/30' : 'border-white/15'
                  }`}
                >
                  <p className="text-[11px] text-slate-200">Sinfda</p>
                  <p className="font-mono-num text-xl sm:text-2xl font-bold text-white mt-0.5">
                    {myClassRankIdx >= 0 && grades.length > 0
                      ? `#${myClassRankIdx + 1}`
                      : '—'}
                  </p>
                </div>
                <div
                  className={`rounded-xl bg-white/10 border px-4 py-3 text-center ${
                    newYearMode ? 'border-sky-200/30' : 'border-white/15'
                  }`}
                >
                  <p className="text-[11px] text-slate-200">Davomat</p>
                  <p className="font-mono-num text-xl sm:text-2xl font-bold text-emerald-300 mt-0.5">
                    {attendanceStats.rate}%
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('achievements')}
                  className={`rounded-xl bg-[#F2BA1D]/15 hover:bg-[#F2BA1D]/25 border px-4 py-3 text-center transition-colors ${
                    newYearMode ? 'border-[#F2BA1D]/65 shadow-[0_0_16px_rgba(242,186,29,0.16)]' : 'border-[#F2BA1D]/40'
                  }`}
                >
                  <p className="text-[11px] text-[#F2BA1D] font-semibold">IDUM Coin</p>
                  <p className="font-mono-num text-xl sm:text-2xl font-extrabold text-[#F2BA1D] mt-0.5">
                    {idumCoinSummary.available}
                  </p>
                </button>
              </div>
            </div>
          </section>

          {/* 1-BO'LIM: BUGUNGI DARS JADVALI (2/3) VA FAOL TOPSHIRIQLAR (1/3) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <section
              className={`lg:col-span-8 bg-white rounded-2xl border shadow-xs p-5 sm:p-6 ${
                newYearMode ? 'border-[#93C5FD]/55' : 'border-slate-200/90'
              }`}
            >
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-lg font-bold text-[#0A1E3D]">Bugungi dars jadvali</h3>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    {classLabel} sinfi · Fan nomi, vaqt, xona va uyga vazifalar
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
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {todaySchedules.map((lesson) => {
                    const hwText = getEffectiveLessonHomework(lesson);
                    return (
                      <div
                        key={lesson.id}
                        className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-3.5 flex flex-col justify-between gap-2.5 hover:border-[#0A1E3D]/30 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 font-mono-num">
                            <span className="font-bold text-[#0A1E3D]">{lesson.lessonOrder}-dars</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {lesson.startTime}–{lesson.endTime}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{formatRoomLabel(lesson.room)}</span>
                          </div>
                          <h4 className="text-sm sm:text-base font-bold text-slate-900 mt-1 truncate">
                            {lesson.subject}
                          </h4>
                          <p className="text-xs text-slate-600 mt-0.5 truncate">{lesson.teacherName}</p>
                        </div>

                        <div className="pt-2 border-t border-slate-200/70 text-xs">
                          <span className="font-semibold text-slate-700">Uyga vazifa: </span>
                          {hwText ? (
                            <span className="text-slate-900 font-medium">{hwText}</span>
                          ) : (
                            <span className="text-slate-400">Kiritilmagan</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section
              className={`lg:col-span-4 bg-white rounded-2xl border shadow-xs p-5 flex flex-col justify-between gap-3.5 ${
                newYearMode ? 'border-[#93C5FD]/55' : 'border-slate-200/90'
              }`}
            >
              <div className="space-y-2.5">
                <h3 className="text-base font-bold text-[#0A1E3D] flex items-center gap-1.5">
                  <span>Faol topshiriqlar</span>
                  {newYearMode && <Snowflake className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('homework')}
                  className="w-full text-left rounded-xl border border-slate-200 hover:border-[#0A1E3D]/40 bg-slate-50/70 p-3 flex items-center justify-between gap-2 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900">Uyga vazifalar</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {pendingHomeworkCount > 0
                        ? `${pendingHomeworkCount} ta bajarilmagan vazifa`
                        : 'Barchasi bajarilgan'}
                    </p>
                  </div>
                  <span className="font-mono-num text-sm font-extrabold px-2.5 py-1 rounded-lg bg-[#0A1E3D] text-[#F2BA1D] shrink-0">
                    {pendingHomeworkCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('tests')}
                  className="w-full text-left rounded-xl border border-slate-200 hover:border-[#0A1E3D]/40 bg-slate-50/70 p-3 flex items-center justify-between gap-2 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900">Tezkor onlayn testlar</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {pendingTestsCount > 0
                        ? `${pendingTestsCount} ta faol test + IDUM Coin`
                        : 'Yangi testlar kutilmoqda'}
                    </p>
                  </div>
                  <span className="font-mono-num text-sm font-extrabold px-2.5 py-1 rounded-lg bg-[#F2BA1D] text-[#0A1E3D] shrink-0">
                    {pendingTestsCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('consultations')}
                  className="w-full text-left rounded-xl border border-slate-200 hover:border-[#0A1E3D]/40 bg-slate-50/70 p-3 flex items-center justify-between gap-2 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900">Qo‘shimcha darslar</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {myBookedSlotIds.size > 0
                        ? `${myBookedSlotIds.size} ta band qilingan dars`
                        : `${consultationSlots.length} ta bo‘sh konsultatsiya`}
                    </p>
                  </div>
                  <span className="font-mono-num text-sm font-extrabold px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 shrink-0">
                    {consultationSlots.length}
                  </span>
                </button>
              </div>

              {/* INTER NATION USLUBIDAGI KUNLIK/HAFTALIK STREAK */}
              <div
                className={`rounded-xl bg-gradient-to-br from-[#0A1E3D] to-[#133568] text-white p-3.5 space-y-2 border ${
                  newYearMode ? 'border-[#93C5FD]/40' : 'border-transparent'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#F2BA1D]/20 text-[#F2BA1D] flex items-center justify-center shrink-0">
                      <Flame className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#F2BA1D] flex items-center gap-1">
                        <span>Haftalik Streak 🔥</span>
                        {newYearMode && <Snowflake className="w-3 h-3 text-sky-200 shrink-0" />}
                      </p>
                      <p className="text-[11px] text-slate-200 truncate">5 kun 100% faollik = +25 Coin</p>
                    </div>
                  </div>
                  <span className="font-mono-num text-base font-extrabold text-[#F2BA1D] shrink-0">
                    {streakSummary.currentStreak} kun
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((step) => {
                    const active = step <= streakSummary.cycleProgress;
                    return (
                      <div
                        key={step}
                        className={`flex-1 h-2 rounded-full ${
                          active ? 'bg-[#F2BA1D]' : 'bg-white/15'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {classAnnouncements.length > 0 && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-[#0A1E3D]">
                    <Megaphone className="w-3.5 h-3.5 text-[#C69214]" />
                    <span>Sinf rahbari e’loni</span>
                  </div>
                  <p className="font-semibold text-slate-800 mt-1 line-clamp-1">
                    {classAnnouncements[0].title}
                  </p>
                  <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">
                    {classAnnouncements[0].message}
                  </p>
                </div>
              )}
            </section>
          </div>

          {/* 1B-BO'LIM: KUN SAVOLI (+5 COIN) & HAFTANING ENG FAOL SINFLARI */}
          <DailyQuestionCard
            student={profile}
            dailyAnswers={dailyQuestionAnswers}
            rankings={effectiveRankings}
            onCoinFeedback={(msg) => {
              setFeedbackMsg(msg);
              setTimeout(() => setFeedbackMsg(null), 5000);
            }}
          />

          {/* 2-KARTOCHKA & 3-KARTOCHKA: BAHOLAR VA REYTING */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* 2-KARTOCHKA: BAHOLAR VA O'RTACHA REYTING */}
            <section className="xl:col-span-2 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div>
                    <h3 className="text-lg font-bold text-[#0A1E3D]">Baholar va o‘rtacha reyting</h3>
                    <p className="text-sm text-slate-500 mt-0.5">
                      Barcha fanlar bo‘yicha shaxsiy baholaringiz va o‘rtacha ko‘rsatkich
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('grades')}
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
                      Hozircha fanlardan baholar qo‘yilmagan.
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      O‘qituvchilar baho qo‘ygach, bu yerda fanlar kesimida natijalar chiqadi.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-4 pb-4 border-b border-slate-100">
                      <div>
                        <p className="text-xs font-semibold text-slate-500">Umumiy o‘rtacha ball</p>
                        <p className="font-mono-num text-3xl font-bold text-[#0A1E3D] mt-0.5">
                          {avgScoreFormatted}{' '}
                          <span className="text-sm font-medium text-slate-400">/ 5.00</span>
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-semibold text-slate-500">Jami baholar</p>
                        <p className="font-mono-num text-xl font-bold text-slate-900 mt-0.5">
                          {grades.length} ta
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {subjectSummaries.slice(0, 6).map((item) => (
                        <div
                          key={item.subject}
                          className="rounded-xl border border-slate-200/80 bg-slate-50/50 px-4 py-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {item.subject}
                            </p>
                            <p className="font-mono-num text-xs text-slate-500 mt-0.5">
                              {item.count} ta baho · Oxirgi: {item.lastScore}
                            </p>
                          </div>
                          <span
                            className={`font-mono-num text-base font-bold shrink-0 ${
                              item.avg >= 4.5
                                ? 'text-emerald-700'
                                : item.avg >= 3.5
                                  ? 'text-[#0A1E3D]'
                                  : 'text-amber-700'
                            }`}
                          >
                            {item.avg.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* 3-KARTOCHKA: REYTING (SINF VA MAKTAB O'RNI) */}
            <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-5">
                  <div>
                    <h3 className="text-lg font-bold text-[#0A1E3D]">Reyting</h3>
                    <p className="text-sm text-slate-500 mt-0.5">Sinf va maktabdagi o‘rningiz</p>
                  </div>
                  <Trophy className="w-6 h-6 text-[#C69214] shrink-0" />
                </div>

                <div className="space-y-3.5">
                  <div className="rounded-xl bg-[#0A1E3D] text-white p-4">
                    <p className="text-xs text-slate-300">Sinfdagi o‘rni ({classLabel})</p>
                    <div className="flex items-baseline justify-between mt-1.5">
                      <p className="font-mono-num text-3xl font-bold text-[#F2BA1D]">
                        {myClassRankIdx >= 0 && grades.length > 0
                          ? `${myClassRankIdx + 1}-o‘rin`
                          : '—'}
                      </p>
                      <span className="font-mono-num text-xs text-slate-300">
                        {classRankings.length} nafar o‘quvchidan
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200/90 p-4">
                    <p className="text-xs text-slate-500">Butun maktab bo‘yicha o‘rni (131-IDUM)</p>
                    <div className="flex items-baseline justify-between mt-1.5">
                      <p className="font-mono-num text-2xl font-bold text-[#0A1E3D]">
                        {mySchoolRankIdx >= 0 && grades.length > 0
                          ? `${mySchoolRankIdx + 1}-o‘rin`
                          : '—'}
                      </p>
                      <span className="font-mono-num text-xs text-slate-500">
                        {effectiveRankings.length} nafar o‘quvchidan
                      </span>
                    </div>
                  </div>

                  {grades.length === 0 && (
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Reyting barcha fanlardan qo‘yilgan o‘rtacha ballar asosida avtomatik hisoblanadi.
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('ranking')}
                className="mt-5 w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-[#0A1E3D] text-xs font-semibold text-[#0A1E3D] hover:text-white transition-colors"
              >
                Reyting jadvalini ko‘rish
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </section>
          </div>

          {/* 4-BO'LIM: TADBIRLAR VA MUSOBAQALAR */}
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-lg font-bold text-[#0A1E3D]">Tadbirlar va musobaqalar</h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  Rasm ustiga bosing — batafsil ma’lumot va qatnashish oynasi ochiladi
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
                <p className="text-sm font-semibold text-slate-700">Hozircha tadbirlar mavjud emas</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {events.slice(0, 3).map((ev) => {
                  const isRegistered = registeredEventIds.has(ev.id);
                  const remainingSeats = Math.max(0, ev.totalCapacity - (ev.registeredCount || 0));
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => openEventDrawer(ev)}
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
                            {isRegistered && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-sans font-semibold text-emerald-700">
                                  Yozilgansiz
                                </span>
                              </>
                            )}
                          </div>
                          <h4 className="text-base font-bold text-slate-900 line-clamp-2 group-hover:text-[#0A1E3D]">
                            {ev.title}
                          </h4>
                          <p className="text-xs text-slate-600 line-clamp-2">{ev.description}</p>
                        </div>
                      </div>
                      <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="text-slate-500 truncate">{ev.location}</span>
                        <span className="font-mono-num font-semibold text-[#0A1E3D] shrink-0">
                          {remainingSeats} o‘rin
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* 5-BO'LIM: DAVOMAT */}
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-lg font-bold text-[#0A1E3D]">Davomat</h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  Darslarga qatnashish statistikasi va oxirgi davomat tarixi
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('attendance')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-[#0A1E3D] text-xs font-semibold text-[#0A1E3D] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Davomat tarixi
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-5">
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-4">
                <p className="text-xs font-semibold text-emerald-800">Keldi</p>
                <p className="font-mono-num text-2xl font-bold text-emerald-900 mt-1">
                  {attendanceStats.present} kun
                </p>
              </div>
              <div className="rounded-xl bg-red-50/70 border border-red-200/80 p-4">
                <p className="text-xs font-semibold text-red-800">Kelmadi</p>
                <p className="font-mono-num text-2xl font-bold text-red-900 mt-1">
                  {attendanceStats.absent} kun
                </p>
              </div>
              <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 p-4">
                <p className="text-xs font-semibold text-amber-800">Sababli</p>
                <p className="font-mono-num text-2xl font-bold text-amber-900 mt-1">
                  {attendanceStats.excused} kun
                </p>
              </div>
            </div>

            {/* Haftalik davomat (Joriy hafta Dush-Shan) */}
            <div className="mb-5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                Haftalik davomat (joriy hafta)
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {weeklyAttendanceDays.map((day) => {
                  const boxClass =
                    day.status === 'present'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : day.status === 'absent'
                        ? 'bg-red-50 border-red-200 text-red-900'
                        : day.status === 'excused'
                          ? 'bg-amber-50 border-amber-200 text-amber-900'
                          : 'bg-slate-50 border-slate-200 text-slate-500';
                  const statusText =
                    day.status === 'present'
                      ? 'Keldi'
                      : day.status === 'absent'
                        ? 'Kelmadi'
                        : day.status === 'excused'
                          ? 'Sababli'
                          : '—';
                  return (
                    <div
                      key={day.isoDate}
                      className={`rounded-xl border px-3 py-2.5 text-center ${boxClass}`}
                    >
                      <p className="text-xs font-bold">{day.shortLabel}</p>
                      <p className="font-mono-num text-[11px] opacity-75">{day.dateLabel}</p>
                      <p className="text-xs font-semibold mt-1">{statusText}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {attendance.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">
                Hozircha davomat yozuvlari kiritilmagan.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {attendance.slice(0, 4).map((rec) => (
                  <div key={rec.id} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">
                        {rec.subject || 'Kunlik davomat'}
                      </p>
                      <p className="text-xs text-slate-500 font-mono-num truncate">
                        {rec.date}
                        {rec.lessonOrder ? ` · ${rec.lessonOrder}-dars` : ''}
                        {rec.note ? ` · ${rec.note}` : ''}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-bold shrink-0 ${
                        rec.status === 'present'
                          ? 'text-emerald-700'
                          : rec.status === 'absent'
                            ? 'text-red-600'
                            : 'text-amber-700'
                      }`}
                    >
                      {rec.status === 'present'
                        ? 'Keldi'
                        : rec.status === 'absent'
                          ? 'Kelmadi'
                          : 'Sababli'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 5.5-BO'LIM: USTOZLAR XABARLARI VA BILDIRISHNOMALAR */}
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-lg font-bold text-[#0A1E3D]">
                  Ustozlar xabarlari va bildirishnomalar
                </h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  O‘qituvchi izohlari, xulq-atvor qaydlari va tizim xabarlari
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('profile');
                    setProfileSubTab('teachers');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 transition-colors"
                >
                  O‘qituvchilar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('profile');
                    setProfileSubTab('notifications');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-[#0A1E3D] text-xs font-semibold text-[#0A1E3D] hover:text-white transition-colors"
                >
                  Barcha xabarlar ({notifications.length})
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {notifications.length === 0 && behaviors.length === 0 ? (
              <div className="py-8 px-4 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200">
                <Bell className="w-7 h-7 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700">
                  Hozircha ustozlardan yangi xabarlar yo‘q
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Bildirishnomalar ({unreadCount} ta o‘qilmagan)
                  </p>
                  {notifications.slice(0, 3).map((n) => (
                    <div
                      key={n.id}
                      className={`rounded-xl border p-3.5 text-sm ${
                        !n.isRead
                          ? 'bg-amber-50/70 border-amber-200'
                          : 'bg-slate-50/60 border-slate-200/80'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold text-slate-900">{n.title}</p>
                        {!n.isRead && (
                          <button
                            type="button"
                            onClick={() => markNotificationRead(n)}
                            className="text-xs font-semibold text-[#0A1E3D] hover:underline shrink-0"
                          >
                            O‘qildi
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.message}</p>
                    </div>
                  ))}
                  {notifications.length === 0 && (
                    <p className="text-xs text-slate-500 py-3">Bildirishnomalar yo‘q.</p>
                  )}
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Ustozlarning so‘nggi izohlari
                  </p>
                  {behaviors.slice(0, 3).map((b) => (
                    <div
                      key={b.id}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">{b.teacherName}</span>
                        <span
                          className={`text-xs font-bold ${
                            b.severity === 'positive'
                              ? 'text-emerald-700'
                              : b.severity === 'red_flag'
                                ? 'text-red-600'
                                : 'text-amber-700'
                          }`}
                        >
                          {b.severity === 'positive'
                            ? 'Rag‘bat'
                            : b.severity === 'red_flag'
                              ? 'Qizil belgi'
                              : 'Ogohlantirish'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 mt-1">{b.reason}</p>
                      <p className="text-[11px] font-mono-num text-slate-500 mt-1">{b.date}</p>
                    </div>
                  ))}
                  {behaviors.length === 0 && (
                    <p className="text-xs text-slate-500 py-3">
                      Ustozlar tomonidan xulq-atvor izohlari kiritilmagan.
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* 6-BO'LIM: MAKTAB YANGILIKLARI */}
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-lg font-bold text-[#0A1E3D]">Maktab yangiliklari</h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  131-IDUM hayotidagi muhim yangiliklar va e’lonlar
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('news')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-[#0A1E3D] text-xs font-semibold text-[#0A1E3D] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Barcha yangiliklar
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {schoolNews.length === 0 ? (
              <div className="py-10 px-4 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200">
                <Newspaper className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700">
                  Hozircha maktab yangiliklari e’lon qilinmagan.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {schoolNews.slice(0, 3).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedNews(item)}
                    className="group text-left rounded-2xl border border-slate-200/90 bg-white overflow-hidden hover:border-[#0A1E3D]/40 hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                        <img
                          src={item.imageUrl || campusFallbackImg}
                          alt={item.title}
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
                        <p className="text-xs text-slate-500 font-mono-num">
                          {item.category} · {item.publishedDate}
                        </p>
                        <h4 className="text-base font-bold text-slate-900 line-clamp-2 group-hover:text-[#0A1E3D]">
                          {item.title}
                        </h4>
                        <p className="text-xs text-slate-600 line-clamp-2">
                          {item.summary || item.content}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* 7-BO'LIM: SINF HAYOTI (CLASS STORIES) */}
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-lg font-bold text-[#0A1E3D] flex items-center gap-2">
                  <Camera className="w-5 h-5 text-[#C69214]" />
                  Sinf hayoti lentasi
                </h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  Sinfdagi tadbirlar, fotolavhalar va erishilgan yutuqlar
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('stories')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-[#0A1E3D] text-xs font-semibold text-[#0A1E3D] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Barcha postlar
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {classStories.length === 0 ? (
              <div className="py-10 px-4 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200">
                <Camera className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700">
                  Hozircha sinf hayoti postlari joylanmagan.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {classStories.slice(0, 2).map((story) => {
                  const myReact = reactionByStoryId.get(story.id);
                  return (
                    <div
                      key={story.id}
                      className="rounded-2xl border border-slate-200/90 bg-slate-50/40 overflow-hidden flex flex-col justify-between"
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
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className="px-2 py-0.5 rounded bg-[#0A1E3D] text-[#F2BA1D] font-bold">
                              {story.className}
                            </span>
                            <span className="font-bold text-[#C69214]">{story.category}</span>
                            <span className="text-slate-400">· {story.authorName}</span>
                          </div>
                          <h4 className="text-sm font-bold text-slate-900">{story.title}</h4>
                          <p className="text-xs text-slate-600 line-clamp-2">{story.content}</p>
                        </div>
                      </div>
                      <div className="px-4 py-2.5 border-t border-slate-200/70 bg-white flex items-center gap-2">
                        <button
                          type="button"
                          disabled={storyReactionBusyId === `${story.id}_heart`}
                          onClick={() => handleToggleStoryReaction(story, 'heart')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-bold transition-colors ${
                            myReact?.heart
                              ? 'bg-rose-50 border-rose-300 text-rose-700'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-rose-50/60'
                          }`}
                        >
                          ❤️ <span className="font-mono-num">{story.heartCount || 0}</span>
                        </button>
                        <button
                          type="button"
                          disabled={storyReactionBusyId === `${story.id}_clap`}
                          onClick={() => handleToggleStoryReaction(story, 'clap')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-bold transition-colors ${
                            myReact?.clap
                              ? 'bg-amber-50 border-amber-300 text-amber-800'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-amber-50/60'
                          }`}
                        >
                          👏 <span className="font-mono-num">{story.clapCount || 0}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: DARS JADVALI                                       */}
      {/* ========================================================= */}
      {activeTab === 'schedule' && (
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#0A1E3D]">{classLabel} sinfi dars jadvali</h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Haftalik fanlar, vaqtlar, xonalar va berilgan uyga vazifalar
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 self-start">
              <button
                type="button"
                onClick={() => setActiveTab('consultations')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0A1E3D] text-[#F2BA1D] text-xs font-bold hover:bg-[#133568] whitespace-nowrap"
              >
                <CalendarPlus className="w-3.5 h-3.5" />
                Qo‘shimcha darslarga yozilish
              </button>
              <div className="flex gap-1 p-1 bg-slate-100 rounded-xl text-xs">
                <button
                  type="button"
                  onClick={() => setScheduleView('matrix')}
                  className={`px-3.5 py-2 rounded-lg font-semibold ${
                    scheduleView === 'matrix' ? 'bg-white text-[#0A1E3D] shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Haftalik jadval
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleView('day')}
                  className={`px-3.5 py-2 rounded-lg font-semibold ${
                    scheduleView === 'day' ? 'bg-white text-[#0A1E3D] shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Kunlik ko‘rinish
                </button>
              </div>
            </div>
          </div>

          {scheduleView === 'matrix' ? (
            schedules.length === 0 ? (
              <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl">
                <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-600">Sinfingiz uchun dars jadvali hali kiritilmagan.</p>
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse min-w-[780px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700">
                      <th className="py-3 px-3 w-24 border-r border-slate-200">Dars</th>
                      {DAYS_OF_WEEK.map((d) => (
                        <th key={d.value} className="py-3 px-3 border-r last:border-r-0 border-slate-200">
                          {d.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {[1, 2, 3, 4, 5, 6, 7].map((order) => (
                      <tr key={order}>
                        <td className="py-2.5 px-3 bg-slate-50/70 border-r border-slate-200 align-top">
                          <p className="font-mono-num font-bold text-[#0A1E3D]">{order}-dars</p>
                          <p className="font-mono-num text-[10px] text-slate-500">
                            {DEFAULT_LESSON_TIMES[order]?.start}
                          </p>
                        </td>
                        {DAYS_OF_WEEK.map((d) => {
                          const cell = schedules.find(
                            (s) => s.dayOfWeek === d.value && s.lessonOrder === order
                          );
                          const cellHw = cell ? getEffectiveLessonHomework(cell) : '';
                          const cellHwItem = cell ? getEffectiveLessonHomeworkItem(cell) : null;
                          const cellHwStatus = cellHwItem ? getHomeworkStatus(cellHwItem) : null;
                          return (
                            <td
                              key={d.value}
                              className="p-2 border-r last:border-r-0 border-slate-200 align-top"
                            >
                              {cell ? (
                                <div className="rounded-lg bg-slate-50 border border-slate-200 p-2 space-y-1">
                                  <p className="font-bold text-slate-900">{cell.subject}</p>
                                  <p className="text-[11px] text-slate-600 truncate">
                                    {cell.teacherName}
                                  </p>
                                  <p className="font-mono-num text-[10px] font-semibold text-[#0A1E3D]">
                                    {formatRoomLabel(cell.room)} · {cell.startTime}
                                  </p>
                                  {cellHw && (
                                    <div className="text-[10px] text-amber-900 bg-amber-50 border border-amber-200/80 rounded px-1.5 py-0.5 space-y-0.5">
                                      <p className="line-clamp-2" title={cellHw}>
                                        Vazifa: {cellHw}
                                      </p>
                                      {cellHwStatus && (
                                        <span
                                          className={`inline-block font-bold ${
                                            cellHwStatus === 'approved'
                                              ? 'text-emerald-700'
                                              : cellHwStatus === 'submitted'
                                                ? 'text-amber-700'
                                                : cellHwStatus === 'revision_requested'
                                                  ? 'text-red-700'
                                                  : 'text-slate-600'
                                          }`}
                                        >
                                          ·{' '}
                                          {cellHwStatus === 'approved'
                                            ? 'Bajarildi'
                                            : cellHwStatus === 'submitted'
                                              ? 'Topshirildi'
                                              : cellHwStatus === 'revision_requested'
                                                ? 'Qayta ishlash'
                                                : 'Kutilmoqda'}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <div className="h-12 flex items-center justify-center text-slate-300">
                                  —
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-xl">
                {DAYS_OF_WEEK.map((day) => (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => setSelectedDay(day.value)}
                    className={`flex-1 min-w-[90px] py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                      selectedDay === day.value ? 'bg-[#0A1E3D] text-white' : 'text-slate-700'
                    }`}
                  >
                    {day.label}
                  </button>
                ))}
              </div>

              {schedules.filter((s) => s.dayOfWeek === selectedDay).length === 0 ? (
                <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl text-sm text-slate-500">
                  Ushbu kun uchun darslar belgilanmagan.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                        <th className="py-3 pr-4">Dars</th>
                        <th className="py-3 pr-4">Vaqt</th>
                        <th className="py-3 pr-4">Fan nomi</th>
                        <th className="py-3 pr-4">O‘qituvchi</th>
                        <th className="py-3 pr-4">Xona</th>
                        <th className="py-3">Uyga vazifa</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {schedules
                        .filter((s) => s.dayOfWeek === selectedDay)
                        .map((entry) => (
                          <tr key={entry.id} className="hover:bg-slate-50">
                            <td className="py-3 pr-4 font-mono-num font-bold text-[#0A1E3D]">
                              {entry.lessonOrder}-dars
                            </td>
                            <td className="py-3 pr-4 font-mono-num text-slate-700 whitespace-nowrap">
                              {entry.startTime} – {entry.endTime}
                            </td>
                            <td className="py-3 pr-4 font-semibold text-slate-900">{entry.subject}</td>
                            <td className="py-3 pr-4 text-slate-700">{entry.teacherName}</td>
                            <td className="py-3 pr-4 font-mono-num font-semibold text-slate-900">
                              {formatRoomLabel(entry.room)}
                            </td>
                            <td className="py-3 text-xs text-slate-600 max-w-xs">
                              {getEffectiveLessonHomework(entry) || '—'}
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
      )}

      {/* ========================================================= */}
      {/* TAB 3: BAHOLAR VA BAHOLAR TARIXI                          */}
      {/* ========================================================= */}
      {activeTab === 'grades' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <SubjectAverageChart grades={grades} title="Fanlar bo‘yicha o‘rtacha ballaringiz" />
            <GradeDistributionChart grades={grades} title="Baholar taqsimoti" subtitle="0 dan 5 ballgacha" />
          </div>

          {/* CHORAKLIK MAQSAD (GOAL TRACKER) */}
          {goalAdvisor.subjectGoals.length > 0 && (
            <div
              className={`bg-white border rounded-2xl shadow-xs p-5 sm:p-6 space-y-4 ${
                newYearMode ? 'border-[#93C5FD]/55' : 'border-slate-200/90'
              }`}
            >
              <div>
                <h3 className="text-base font-bold text-[#0A1E3D] flex items-center gap-2">
                  <Target className="w-5 h-5 text-[#C69214]" />
                  <span>Choraklik maqsad (Goal Tracker)</span>
                  {newYearMode && <Snowflake className="w-4 h-4 text-sky-400 shrink-0" />}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Har bir fan bo‘yicha joriy choraklik prognoz va «5» baho olish uchun kerakli ballar
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {goalAdvisor.subjectGoals.map((g) => (
                  <div
                    key={g.subject}
                    className={`rounded-xl border bg-slate-50/70 p-3.5 space-y-1.5 ${
                      newYearMode ? 'border-[#93C5FD]/45' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-slate-900 truncate">{g.subject}</span>
                      <span className="font-mono-num text-xs font-extrabold px-2 py-0.5 rounded bg-[#0A1E3D] text-[#F2BA1D]">
                        Prognoz: {g.quarterlyForecast}
                      </span>
                    </div>
                    <p className="font-mono-num text-xs text-slate-500">
                      O‘rtacha: <strong className="text-slate-900">{g.avg.toFixed(2)}</strong> ({g.count} ta baho)
                    </p>
                    <p className="text-xs font-medium text-[#0A1E3D]">
                      {g.neededFivesFor5 === 0
                        ? 'Chorakda «5» chiqishiga tayyor!'
                        : `Chorakda 5 chiqishi uchun yana ${g.neededFivesFor5} ta «5» ball kerak`}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-[#0A1E3D]">Baholar tarixi</h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  Faqat sizning shaxsiy baholaringiz. Noto‘g‘ri qo‘yilgan bahoga e’tiroz bildirish mumkin.
                </p>
              </div>
              {gradeSubjects.length > 0 && (
                <select
                  value={gradeSubjectFilter}
                  onChange={(e) => setGradeSubjectFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white text-slate-800 self-start"
                >
                  <option value="all">Barcha fanlar ({grades.length})</option>
                  {gradeSubjects.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {filteredGrades.length === 0 ? (
              <p className="text-sm text-slate-500 py-12 text-center">Hozircha baholar tarixi bo‘sh.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-3 pr-4">Sana</th>
                      <th className="py-3 pr-4">Fan</th>
                      <th className="py-3 pr-4">O‘qituvchi</th>
                      <th className="py-3 pr-4">Izoh</th>
                      <th className="py-3 pr-4">Ball</th>
                      <th className="py-3 text-right">Harakat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredGrades.map((g) => (
                      <tr key={g.id} className="hover:bg-slate-50">
                        <td className="py-3 pr-4 font-mono-num text-slate-600 whitespace-nowrap">
                          {g.date} · {g.lessonOrder}-dars
                        </td>
                        <td className="py-3 pr-4 font-semibold text-slate-900">{g.subject}</td>
                        <td className="py-3 pr-4 text-slate-700">{g.teacherName}</td>
                        <td className="py-3 pr-4 text-slate-600 max-w-xs truncate">
                          {g.comment || (g.score === 0 ? 'Darsda qatnashmadi / faollik yo‘q' : '—')}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`font-mono-num font-bold ${
                              g.score >= 4
                                ? 'text-emerald-700'
                                : g.score === 0
                                  ? 'text-red-600'
                                  : 'text-amber-700'
                            }`}
                          >
                            {g.score} / 5
                          </span>
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          {g.status === 'active' ? (
                            <button
                              type="button"
                              onClick={() =>
                                setAppealTarget({
                                  type: 'grade',
                                  id: g.id,
                                  summary: `${g.subject} (${g.date}) — ${g.score} ball`,
                                  teacherId: g.teacherId,
                                  teacherName: g.teacherName,
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                            >
                              <MessageSquareWarning className="w-3.5 h-3.5 text-[#0A1E3D]" />
                              E’tiroz bildirish
                            </button>
                          ) : (
                            <span className="text-xs font-medium text-slate-500">
                              {g.status === 'appealed' ? 'E’tiroz yuborilgan' : 'Qayta ko‘rilgan'}
                            </span>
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

      {/* ========================================================= */}
      {/* TAB 3.5: UYGA VAZIFALAR VA DARS MATERIALLARI              */}
      {/* ========================================================= */}
      {activeTab === 'homework' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#0A1E3D] flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-[#C69214]" />
                Uyga vazifalar va dars materiallari
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                {classLabel} sinfi uchun o‘qituvchilar bergan vazifalar, konspektlar va slaydlar
              </p>
            </div>
            <div className="flex gap-1 p-1 bg-slate-100 rounded-xl text-xs self-start">
              {(
                [
                  { id: 'all', label: `Barchasi (${homeworks.length})` },
                  { id: 'pending', label: `Bajarilmagan (${pendingHomeworkCount})` },
                  { id: 'completed', label: `Bajarilgan (${homeworks.length - pendingHomeworkCount})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setHomeworkFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap ${
                    homeworkFilter === f.id
                      ? 'bg-white text-[#0A1E3D] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredHomeworks.length === 0 ? (
            <div className="bg-white border border-slate-200/90 rounded-2xl p-12 text-center">
              <ClipboardList className="w-9 h-9 text-slate-300 mx-auto mb-2.5" />
              <p className="text-base font-semibold text-slate-700">
                Ushbu bo‘limda hozircha uyga vazifalar yo‘q.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredHomeworks.map((hw) => {
                const status = getHomeworkStatus(hw);
                const comp = homeworkCompletionById.get(hw.id);
                const hasQuiz = Boolean(hw.questions && hw.questions.length >= 3);
                const coinReward = hw.coinReward || 10;
                return (
                  <div
                    key={hw.id}
                    className={`bg-white rounded-2xl border p-5 flex flex-col justify-between gap-4 shadow-xs ${
                      status === 'approved'
                        ? 'border-emerald-300 bg-emerald-50/20'
                        : status === 'submitted'
                          ? 'border-amber-300 bg-amber-50/20'
                          : status === 'revision_requested'
                            ? 'border-red-300 bg-red-50/20'
                            : 'border-slate-200/90'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold px-2.5 py-1 rounded-lg bg-[#0A1E3D] text-[#F2BA1D]">
                            {hw.subject} {hw.lessonOrder ? `· ${hw.lessonOrder}-dars` : ''}
                          </span>
                          <span
                            className={`font-bold px-2 py-1 rounded-lg text-[11px] ${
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
                              ? 'Bajarildi'
                              : status === 'submitted'
                                ? 'Topshirildi'
                                : status === 'revision_requested'
                                  ? 'Qayta ishlash'
                                  : 'Kutilmoqda'}
                          </span>
                        </div>
                        <span className="font-mono-num text-xs font-semibold text-slate-600">
                          Muddat: {hw.dueDate}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{hw.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                        {hw.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span>O‘qituvchi: {hw.teacherName}</span>
                        {hasQuiz && (
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-[#0A1E3D] font-bold">
                            Avto-test ({hw.questions!.length} savol) · +{coinReward} Coin
                          </span>
                        )}
                      </div>
                      {typeof comp?.quizCorrectCount === 'number' &&
                        typeof comp?.quizTotalQuestions === 'number' && (
                          <p className="text-xs font-mono-num font-bold text-[#0A1E3D]">
                            Test natijasi: {comp.quizCorrectCount}/{comp.quizTotalQuestions} to‘g‘ri
                            {comp.coinsAwarded ? ` · +${comp.coinsAwarded} IDUM Coin` : ''}
                          </p>
                        )}
                      {comp?.teacherFeedback && (
                        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
                          Ustoz izohi: {comp.teacherFeedback}
                        </p>
                      )}
                      {hw.materialUrl && (
                        <a
                          href={hw.materialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0A1E3D] bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-[#C69214]" />
                          {hw.materialTitle || 'Konspekt / Slaydni ochish'}
                        </a>
                      )}
                    </div>

                    {status === 'approved' ? (
                      <div className="w-full py-2.5 px-4 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 bg-emerald-600 text-white">
                        <CheckCircle2 className="w-4 h-4" />
                        Bajarildi{comp?.coinsAwarded ? ` (+${comp.coinsAwarded} IDUM Coin)` : ''}
                      </div>
                    ) : status === 'submitted' ? (
                      <div className="flex items-center gap-2">
                        <div className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold bg-amber-100 text-amber-900 text-center">
                          Topshirildi — ustoz tekshiruvida
                        </div>
                        <button
                          type="button"
                          onClick={() => openHomeworkSubmitModal(hw)}
                          className="px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Tahrirlash
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openHomeworkSubmitModal(hw)}
                        className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors ${
                          status === 'revision_requested'
                            ? 'bg-red-600 hover:bg-red-700 text-white'
                            : 'bg-[#F2BA1D] hover:bg-[#e5ae14] text-[#0A1E3D]'
                        }`}
                      >
                        {status === 'revision_requested' ? (
                          <RotateCcw className="w-4 h-4" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        {status === 'revision_requested'
                          ? hasQuiz
                            ? 'Testni qayta yechish'
                            : 'Qayta topshirish'
                          : hasQuiz
                            ? `Testni yechish (+${coinReward} Coin)`
                            : 'Vazifani topshirish'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3.6: TEZKOR ONLAYN TESTLAR (AVTO-BAHOLASH + COIN)     */}
      {/* ========================================================= */}
      {activeTab === 'tests' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#0A1E3D] flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-[#C69214]" />
                Tezkor onlayn testlar (Avto-baholash)
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Testni yeching — tizim avtomatik tekshirib jurnalga baho va IDUM Coin qo‘shadi
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-bold">
              <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-[#0A1E3D] font-mono-num">
                Jami: {onlineTests.length}
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono-num">
                Yechilgan: {testSubmissions.length}
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 font-mono-num">
                Test Coin: +{idumCoinSummary.fromTests}
              </span>
            </div>
          </div>

          {lastTestResult && (
            <div className="rounded-2xl bg-[#0A1E3D] text-white p-5 border border-[#1E3A6E] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-[#F2BA1D]">Avto-baholash natijasi</p>
                <h3 className="text-lg font-extrabold mt-0.5">{lastTestResult.testTitle}</h3>
                <p className="text-xs text-slate-200 mt-1">
                  To‘g‘ri javoblar: <strong className="font-mono-num">{lastTestResult.correctCount}/{lastTestResult.totalQuestions}</strong> ({lastTestResult.percentage}%) · Jurnalga{' '}
                  <strong className="text-[#F2BA1D] font-mono-num">{lastTestResult.score} ball</strong> va{' '}
                  <strong className="text-emerald-300 font-mono-num">+{lastTestResult.coinsEarned} IDUM Coin</strong> qo‘shildi!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLastTestResult(null)}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold shrink-0"
              >
                Yopish
              </button>
            </div>
          )}

          {onlineTests.length === 0 ? (
            <div className="bg-white border border-slate-200/90 rounded-2xl p-12 text-center">
              <CheckSquare className="w-9 h-9 text-slate-300 mx-auto mb-2.5" />
              <p className="text-base font-semibold text-slate-700">
                Hozircha sinfingiz uchun faol onlayn testlar yaratilmagan.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {onlineTests.map((t) => {
                const sub = submissionByTestId.get(t.id);
                return (
                  <div
                    key={t.id}
                    className={`bg-white rounded-2xl border p-5 flex flex-col justify-between gap-4 shadow-xs ${
                      sub ? 'border-emerald-300 bg-emerald-50/15' : 'border-slate-200/90'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold px-2.5 py-1 rounded-lg bg-[#0A1E3D] text-[#F2BA1D]">
                          {t.subject}
                        </span>
                        <span className="font-mono-num font-bold text-[#C69214]">
                          +{t.coinReward} IDUM Coin
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{t.title}</h3>
                      {t.description && (
                        <p className="text-xs text-slate-600">{t.description}</p>
                      )}
                      <div className="flex flex-wrap gap-3 text-[11px] text-slate-500 font-mono-num pt-1">
                        <span>{t.questionsCount} ta savol</span>
                        <span>·</span>
                        <span>{t.durationMinutes} daqiqa</span>
                        {t.dueDate && (
                          <>
                            <span>·</span>
                            <span>Muddat: {t.dueDate}</span>
                          </>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500">O‘qituvchi: {t.teacherName}</p>
                    </div>

                    {sub ? (
                      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <p className="font-bold text-emerald-900">
                            Topshirilgan · {sub.correctCount}/{sub.totalQuestions} ({sub.percentage}%)
                          </p>
                          <p className="text-emerald-700 font-mono-num mt-0.5">
                            Jurnal: {sub.score} ball · +{sub.coinsEarned} Coin
                          </p>
                        </div>
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTakingTest(t);
                          setTestAnswers(new Array(t.questions.length).fill(-1));
                        }}
                        className="w-full py-2.5 px-4 rounded-xl bg-[#0A1E3D] hover:bg-[#132d59] text-[#F2BA1D] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Testni boshlash
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: REYTING                                            */}
      {/* ========================================================= */}
      {activeTab === 'ranking' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-[#0A1E3D] text-white p-6">
              <p className="text-xs text-slate-300">Sinfdagi o‘rningiz ({classLabel})</p>
              <p className="font-mono-num text-3xl font-bold text-[#F2BA1D] mt-2">
                {myClassRankIdx >= 0 && grades.length > 0
                  ? `${myClassRankIdx + 1}-o‘rin / ${classRankings.length}`
                  : `— / ${classRankings.length}`}
              </p>
              <p className="text-xs text-slate-300 mt-1.5">
                O‘rtacha ko‘rsatkich: <strong className="font-mono-num text-white">{avgScoreFormatted}</strong>
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs p-6">
              <p className="text-xs font-semibold text-slate-500">Butun maktab bo‘yicha o‘rningiz</p>
              <p className="font-mono-num text-3xl font-bold text-[#0A1E3D] mt-2">
                {mySchoolRankIdx >= 0 && grades.length > 0
                  ? `${mySchoolRankIdx + 1}-o‘rin / ${effectiveRankings.length}`
                  : `— / ${effectiveRankings.length}`}
              </p>
              <p className="text-xs text-slate-500 mt-1.5">
                Barcha sinf va fanlar bo‘yicha avtomatik yangilanadi
              </p>
            </div>
            <div className="rounded-2xl bg-amber-50/80 border border-amber-200 p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs font-bold text-[#0A1E3D] flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-[#C69214]" />
                  Reyting kalkulyatori
                </p>
                <p className="text-xs text-slate-700 mt-2 leading-relaxed font-medium">
                  {goalAdvisor.rankAdvice}
                </p>
              </div>
              {goalAdvisor.topClassmateName && !goalAdvisor.isClassLeader && (
                <p className="text-[11px] font-mono-num text-slate-600 mt-2">
                  Sinf peshqadami: {goalAdvisor.topClassmateName} ({goalAdvisor.topClassmateAvg.toFixed(2)})
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Class Leaderboard */}
            <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6">
              <h3 className="text-lg font-bold text-[#0A1E3D] mb-1">{classLabel} sinfi reytingi</h3>
              <p className="text-xs text-slate-500 mb-4">
                Sinfdoshlar o‘rtasidagi o‘rtacha ball bo‘yicha tartib
              </p>
              {classRankings.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">Reyting ma’lumotlari topilmadi.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                        <th className="py-2.5 pr-3 w-14">O‘rin</th>
                        <th className="py-2.5 pr-3">O‘quvchi</th>
                        <th className="py-2.5 pr-3 text-right">Baholar</th>
                        <th className="py-2.5 text-right">O‘rtacha</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {classRankings.map((r, idx) => {
                        const isMe = r.studentId === profile.uid;
                        return (
                          <tr
                            key={r.studentId}
                            className={isMe ? 'bg-[#F2BA1D]/15 font-semibold' : 'hover:bg-slate-50'}
                          >
                            <td className="py-2.5 pr-3 font-mono-num font-bold text-[#0A1E3D]">
                              {idx + 1}
                            </td>
                            <td className="py-2.5 pr-3 text-slate-900">
                              <button
                                type="button"
                                onClick={() =>
                                  setProfileLookup({
                                    uid: r.studentId,
                                    fallback: {
                                      uid: r.studentId,
                                      firstName: r.firstName,
                                      lastName: r.lastName,
                                      role: 'student',
                                      classId: r.classId,
                                      className: r.className,
                                    },
                                  })
                                }
                                className="text-left hover:text-[#0A1E3D] hover:underline font-medium"
                              >
                                {r.lastName} {r.firstName}
                              </button>
                              {isMe && <span className="ml-2 text-xs text-[#0A1E3D]">(Siz)</span>}
                            </td>
                            <td className="py-2.5 pr-3 text-right font-mono-num text-slate-600">
                              {r.gradesCount}
                            </td>
                            <td className="py-2.5 text-right font-mono-num font-bold text-[#0A1E3D]">
                              {r.averageScore.toFixed(2)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* School-wide Top Leaderboard */}
            <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6">
              <h3 className="text-lg font-bold text-[#0A1E3D] mb-1">131-IDUM umumiy reytingi</h3>
              <p className="text-xs text-slate-500 mb-4">
                Maktab bo‘yicha eng yuqori natija ko‘rsatayotgan o‘quvchilar
              </p>
              {effectiveRankings.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">Reyting ma’lumotlari topilmadi.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                        <th className="py-2.5 pr-3 w-14">O‘rin</th>
                        <th className="py-2.5 pr-3">O‘quvchi</th>
                        <th className="py-2.5 pr-3">Sinf</th>
                        <th className="py-2.5 text-right">O‘rtacha</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {effectiveRankings.slice(0, 30).map((r, idx) => {
                        const isMe = r.studentId === profile.uid;
                        return (
                          <tr
                            key={r.studentId}
                            className={isMe ? 'bg-[#F2BA1D]/15 font-semibold' : 'hover:bg-slate-50'}
                          >
                            <td className="py-2.5 pr-3 font-mono-num font-bold text-[#0A1E3D]">
                              {idx + 1}
                            </td>
                            <td className="py-2.5 pr-3 text-slate-900">
                              <button
                                type="button"
                                onClick={() =>
                                  setProfileLookup({
                                    uid: r.studentId,
                                    fallback: {
                                      uid: r.studentId,
                                      firstName: r.firstName,
                                      lastName: r.lastName,
                                      role: 'student',
                                      classId: r.classId,
                                      className: r.className,
                                    },
                                  })
                                }
                                className="text-left hover:text-[#0A1E3D] hover:underline font-medium"
                              >
                                {r.lastName} {r.firstName}
                              </button>
                              {isMe && <span className="ml-2 text-xs text-[#0A1E3D]">(Siz)</span>}
                            </td>
                            <td className="py-2.5 pr-3 text-slate-600">{r.className}</td>
                            <td className="py-2.5 text-right font-mono-num font-bold text-[#0A1E3D]">
                              {r.averageScore.toFixed(2)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* FANLAR BO'YICHA TOP-10 REYTING */}
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-[#0A1E3D]">Fanlar bo‘yicha Top-10 reyting</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ixtisoslashtirilgan fanlar kesimida maktabning eng kuchli 10 nafar o‘quvchisi
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {availableRankingSubjects.map((subj) => (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => setSelectedSubjectRanking(subj)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                      selectedSubjectRanking === subj
                        ? 'bg-[#0A1E3D] text-[#F2BA1D]'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {subj}
                  </button>
                ))}
              </div>
            </div>

            {subjectTop10Rankings.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                {selectedSubjectRanking} fani bo‘yicha hali reyting ma’lumotlari shakllanmagan.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-2.5 pr-3 w-14">Top</th>
                      <th className="py-2.5 pr-3">O‘quvchi</th>
                      <th className="py-2.5 pr-3">Sinf</th>
                      <th className="py-2.5 pr-3 text-right">Baholar</th>
                      <th className="py-2.5 text-right">{selectedSubjectRanking} o‘rtachasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {subjectTop10Rankings.map((r, idx) => {
                      const isMe = r.studentId === profile.uid;
                      return (
                        <tr
                          key={r.studentId}
                          className={isMe ? 'bg-[#F2BA1D]/15 font-semibold' : 'hover:bg-slate-50'}
                        >
                          <td className="py-2.5 pr-3 font-mono-num font-bold text-[#0A1E3D]">
                            #{idx + 1}
                          </td>
                          <td className="py-2.5 pr-3 text-slate-900">
                            {r.lastName} {r.firstName}
                            {isMe && <span className="ml-2 text-xs text-[#0A1E3D]">(Siz)</span>}
                          </td>
                          <td className="py-2.5 pr-3 text-slate-600">{r.className}</td>
                          <td className="py-2.5 pr-3 text-right font-mono-num text-slate-600">
                            {r.count} ta
                          </td>
                          <td className="py-2.5 text-right font-mono-num font-bold text-[#0A1E3D]">
                            {r.avg.toFixed(2)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 5: TADBIRLAR VA MUSOBAQALAR                           */}
      {/* ========================================================= */}
      {activeTab === 'events' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#0A1E3D]">Tadbirlar va musobaqalar</h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Maktab tadbirlari, olimpiadalar va tanlovlarda qatnashish uchun ariza yuboring
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={eventSearch}
                onChange={(e) => setEventSearch(e.target.value)}
                placeholder="Tadbir nomi yoki joyi..."
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900"
              />
            </div>
          </div>

          {filteredEvents.length === 0 ? (
            <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-14 text-center">
              <Sparkles className="w-9 h-9 text-slate-300 mx-auto mb-2.5" />
              <p className="text-base font-semibold text-slate-700">Hozircha tadbirlar mavjud emas</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredEvents.map((ev) => {
                const isRegistered = registeredEventIds.has(ev.id);
                const remainingSeats = Math.max(0, ev.totalCapacity - (ev.registeredCount || 0));
                const classUsed = (ev.classCounts || {})[profile.classId || ''] || 0;
                const classRemaining = Math.max(0, ev.perClassLimit - classUsed);

                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => openEventDrawer(ev)}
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
                        <div className="flex items-center gap-2 text-xs text-slate-500 font-mono-num">
                          <span>{ev.date}</span>
                          <span aria-hidden="true">·</span>
                          <span>{ev.time}</span>
                          {isRegistered && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-sans font-bold text-emerald-700">
                                Ro‘yxatdan o‘tilgan
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 line-clamp-2 group-hover:text-[#0A1E3D]">
                          {ev.title}
                        </h3>
                        <p className="text-xs text-slate-600 line-clamp-3">{ev.description}</p>
                      </div>
                    </div>

                    <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between text-xs">
                      <span className="text-slate-600 truncate">{ev.location}</span>
                      <span className="font-mono-num font-semibold text-[#0A1E3D] shrink-0">
                        {remainingSeats} o‘rin · Sinf: {classRemaining}/{ev.perClassLimit}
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
      {/* TAB 6: DAVOMAT                                            */}
      {/* ========================================================= */}
      {activeTab === 'attendance' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div
              className={`bg-white border rounded-2xl shadow-xs p-5 ${
                newYearMode ? 'border-[#93C5FD]/60' : 'border-slate-200/90'
              }`}
            >
              <p className="text-xs font-semibold text-slate-500 flex items-center justify-between gap-1">
                <span>Umumiy davomat</span>
                {newYearMode && <Snowflake className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
              </p>
              <p className="font-mono-num text-3xl font-bold text-[#0A1E3D] mt-1.5">
                {attendanceStats.rate}%
              </p>
              <p className="text-xs text-slate-500 mt-1">Jami {attendanceStats.total} kun</p>
            </div>
            <div
              className={`bg-emerald-50/70 border rounded-2xl p-5 ${
                newYearMode ? 'border-emerald-300/80 ring-1 ring-sky-200/50' : 'border-emerald-200'
              }`}
            >
              <p className="text-xs font-semibold text-emerald-800">Keldi</p>
              <p className="font-mono-num text-3xl font-bold text-emerald-900 mt-1.5">
                {attendanceStats.present}
              </p>
              <p className="text-xs text-emerald-700 mt-1">Maktabda qatnashgan</p>
            </div>
            <div
              className={`bg-red-50/70 border rounded-2xl p-5 ${
                newYearMode ? 'border-red-300/80 ring-1 ring-sky-200/40' : 'border-red-200'
              }`}
            >
              <p className="text-xs font-semibold text-red-800">Kelmadi</p>
              <p className="font-mono-num text-3xl font-bold text-red-900 mt-1.5">
                {attendanceStats.absent}
              </p>
              <p className="text-xs text-red-700 mt-1">Sababsiz qoldirilgan</p>
            </div>
            <div
              className={`bg-amber-50/70 border rounded-2xl p-5 ${
                newYearMode ? 'border-amber-300/80 ring-1 ring-sky-200/40' : 'border-amber-200'
              }`}
            >
              <p className="text-xs font-semibold text-amber-800">Sababli</p>
              <p className="font-mono-num text-3xl font-bold text-amber-900 mt-1.5">
                {attendanceStats.excused}
              </p>
              <p className="text-xs text-amber-700 mt-1">Sabablarga ko‘ra qoldirilgan</p>
            </div>
          </div>

          <div
            className={`bg-white border rounded-2xl shadow-xs p-5 sm:p-6 space-y-5 ${
              newYearMode ? 'border-[#93C5FD]/55' : 'border-slate-200/90'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-[#0A1E3D]">Kunlik davomat tarixi</h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  Sinf rahbari tomonidan qayd etilgan kunlik davomat yozuvlari
                </p>
              </div>
              <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-xl text-xs self-start">
                {(
                  [
                    { id: 'all', label: 'Barchasi' },
                    { id: 'present', label: 'Keldi' },
                    { id: 'absent', label: 'Kelmadi' },
                    { id: 'excused', label: 'Sababli' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setAttendanceFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg font-semibold ${
                      attendanceFilter === f.id
                        ? 'bg-white text-[#0A1E3D] shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredAttendance.length === 0 ? (
              <p className="text-sm text-slate-500 py-12 text-center">
                Tanlangan holat bo‘yicha davomat yozuvlari topilmadi.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-3 pr-4">Sana</th>
                      <th className="py-3 pr-4">Tur</th>
                      <th className="py-3 pr-4">Holat</th>
                      <th className="py-3 pr-4">Izoh</th>
                      <th className="py-3 text-right">Mas’ul</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAttendance.map((rec) => (
                      <tr key={rec.id} className="hover:bg-slate-50">
                        <td className="py-3 pr-4 font-mono-num text-slate-600 whitespace-nowrap">
                          {rec.date}
                          {rec.lessonOrder ? ` · ${rec.lessonOrder}-dars` : ''}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-slate-900">
                          {rec.subject || 'Kunlik davomat'}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`font-bold text-xs ${
                              rec.status === 'present'
                                ? 'text-emerald-700'
                                : rec.status === 'absent'
                                  ? 'text-red-600'
                                  : 'text-amber-700'
                            }`}
                          >
                            {rec.status === 'present'
                              ? 'Keldi'
                              : rec.status === 'absent'
                                ? 'Kelmadi'
                                : 'Sababli'}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-slate-600">{rec.note || '—'}</td>
                        <td className="py-3 text-right text-slate-500 text-xs">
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

      {/* ========================================================= */}
      {/* TAB 7: MAKTAB YANGILIKLARI                                */}
      {/* ========================================================= */}
      {activeTab === 'news' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#0A1E3D]">Maktab yangiliklari</h2>
              <p className="text-sm text-slate-500 mt-0.5">
                131-IDUM yangiliklari, tanlovlar va muhim e’lonlar
              </p>
            </div>
            {newsCategories.length > 0 && (
              <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-xl text-xs self-start">
                <button
                  type="button"
                  onClick={() => setNewsCategoryFilter('all')}
                  className={`px-3 py-1.5 rounded-lg font-semibold ${
                    newsCategoryFilter === 'all'
                      ? 'bg-white text-[#0A1E3D] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Barchasi
                </button>
                {newsCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setNewsCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg font-semibold ${
                      newsCategoryFilter === cat
                        ? 'bg-white text-[#0A1E3D] shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {filteredNews.length === 0 ? (
            <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-14 text-center">
              <Newspaper className="w-9 h-9 text-slate-300 mx-auto mb-2.5" />
              <p className="text-base font-semibold text-slate-700">
                Hozircha maktab yangiliklari e’lon qilinmagan.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredNews.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedNews(item)}
                  className="group text-left bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden hover:border-[#0A1E3D]/40 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                      <img
                        src={item.imageUrl || campusFallbackImg}
                        alt={item.title}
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
                        {item.category} · {item.publishedDate}
                      </p>
                      <h3 className="text-lg font-bold text-slate-900 line-clamp-2 group-hover:text-[#0A1E3D]">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-600 line-clamp-3">
                        {item.summary || item.content}
                      </p>
                    </div>
                  </div>
                  <div className="px-5 py-3 border-t border-slate-100 text-xs font-semibold text-[#0A1E3D] flex items-center justify-between">
                    <span>Batafsil o‘qish</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB: E-KUTUBXONA                                          */}
      {/* ========================================================= */}
      {activeTab === 'library' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#0A1E3D] flex items-center gap-2">
                <Library className="w-5 h-5 text-[#C69214]" />
                131-IDUM E-Kutubxona
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Maktab darsliklari (PDF o‘qish havolalari), olimpiada to‘plamlari va tavsiya etilgan
                badiiy kitoblar. Har bir o‘qilgan kitob uchun +15 IDUM Coin!
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={librarySearch}
                  onChange={(e) => setLibrarySearch(e.target.value)}
                  placeholder="Kitob yoki fan qidirish..."
                  className="pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 w-52"
                />
              </div>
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
                  onClick={() => setLibraryCategory(cat.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                    libraryCategory === cat.id
                      ? 'bg-[#0A1E3D] text-[#F2BA1D]'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredBooks.map((book) => {
              const isRead = readBookIds.has(book.id);
              const myReservation = activeReservationByBookId.get(book.id);
              const totalCopies = typeof book.totalCopies === 'number' ? Math.max(0, book.totalCopies) : 5;
              const baseReserved = typeof book.reservedCount === 'number' ? Math.max(0, book.reservedCount) : 0;
              const effectiveReserved = myReservation ? Math.max(baseReserved, 1) : baseReserved;
              const availableCopies = Math.max(0, totalCopies - effectiveReserved);

              return (
                <div
                  key={book.id}
                  className="bg-white border border-slate-200/90 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold px-2.5 py-1 rounded-lg bg-[#0A1E3D]/5 text-[#0A1E3D]">
                        {book.subject} · {book.gradeLabel}
                      </span>
                      {isRead ? (
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg">
                          <CheckCircle2 className="w-3.5 h-3.5" /> O‘qilgan
                        </span>
                      ) : (
                        <span className="font-mono-num font-bold text-[#C69214]">+15 Coin</span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-[#0A1E3D] leading-snug">
                      {book.title}
                    </h3>
                    <p className="text-xs font-medium text-slate-500">
                      Muallif: {book.author} · {book.pagesCount} bet
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">{book.description}</p>

                    <div
                      className={`rounded-xl px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2 border ${
                        availableCopies > 0
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                          : 'bg-red-50/70 border-red-200 text-red-800'
                      }`}
                    >
                      <span>Maktab kutubxonasida mavjud</span>
                      <span className="font-mono-num font-extrabold">
                        {availableCopies} dona
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-slate-100">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openBookReaderModal(book)}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-[#0A1E3D] hover:bg-[#122e5c] text-[#F2BA1D] text-xs font-extrabold transition-colors inline-flex items-center justify-center gap-1.5"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        O‘qish (PDF & Konspekt)
                      </button>
                      {book.pdfUrl.startsWith('data:application/pdf') ? (
                        <button
                          type="button"
                          onClick={() => openBookReaderModal(book)}
                          className="p-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50"
                          title="PDF kitobni ochish"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                      ) : (
                        <a
                          href={book.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50"
                          title="Rasmiy PDF portalni ochish"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={
                        busyBookReserveId === book.id || (!myReservation && availableCopies <= 0)
                      }
                      onClick={() => handleToggleBookReservation(book)}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-50 ${
                        myReservation
                          ? 'bg-amber-100 border border-amber-300 text-amber-950 hover:bg-amber-200'
                          : 'bg-slate-100 hover:bg-slate-200 text-[#0A1E3D] border border-slate-200'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      {busyBookReserveId === book.id
                        ? 'Saqlanmoqda...'
                        : myReservation
                          ? 'Band qilingan · Bronni bekor qilish'
                          : availableCopies > 0
                            ? 'Band qilish (Bron)'
                            : 'Kutubxonada bo‘sh nusxa qolmagan'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {filteredBooks.length === 0 && (
            <div className="bg-white border border-slate-200/90 rounded-2xl p-10 text-center">
              <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">
                Ushbu bo‘lim yoki qidiruv bo‘yicha PDF kitob topilmadi.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB: TO'GARAKLAR                                          */}
      {/* ========================================================= */}
      {activeTab === 'clubs' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#0A1E3D] flex items-center gap-2">
                <Compass className="w-5 h-5 text-[#C69214]" />
                Maktab to‘garaklari
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Dasturlash, Robototexnika, Shaxmat, Ingliz tili va fan olimpiadalari to‘garaklariga
                onlayn yoziling (+20 IDUM Coin har bir to‘garak uchun).
              </p>
            </div>
            <div className="text-xs font-bold text-[#0A1E3D] bg-amber-50 border border-amber-200 px-3.5 py-2 rounded-xl">
              Siz yozilgan to‘garaklar: {clubEnrollments.length} ta
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {SCHOOL_CLUBS.map((club) => {
              const isEnrolled = enrolledClubIds.has(club.id);
              const isBusy = busyClubId === club.id;
              return (
                <div
                  key={club.id}
                  className={`bg-white rounded-2xl border p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-xs ${
                    isEnrolled ? 'border-emerald-300 ring-1 ring-emerald-100' : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-[#0A1E3D] text-[#F2BA1D]">
                        {club.category}
                      </span>
                      {isEnrolled && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                          <CheckCircle2 className="w-3.5 h-3.5" /> A’zosiz
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-extrabold text-[#0A1E3D]">{club.name}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{club.description}</p>
                    <div className="space-y-1 text-xs text-slate-700 pt-1">
                      <p>
                        <strong>Rahbar:</strong> {club.teacherName}
                      </p>
                      <p>
                        <strong>Vaqti:</strong> {club.scheduleText}
                      </p>
                      <p>
                        <strong>Joyi:</strong> {club.room} · Sig‘im: {club.maxCapacity} o‘quvchi
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={async () => {
                      setBusyClubId(club.id);
                      try {
                        if (isEnrolled) {
                          await leaveClub({ student: profile, clubId: club.id });
                          setFeedbackMsg(`«${club.name}» to‘garagi a’zoligi bekor qilindi.`);
                        } else {
                          await enrollInClub({ student: profile, club });
                          setFeedbackMsg(
                            `Siz «${club.name}» to‘garagiga muvaffaqiyatli yozildingiz (+20 IDUM Coin)!`
                          );
                        }
                        setTimeout(() => setFeedbackMsg(null), 5000);
                      } catch (err) {
                        setFeedbackMsg(formatFirestoreErrorUz(err));
                      } finally {
                        setBusyClubId(null);
                      }
                    }}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold transition-colors disabled:opacity-50 ${
                      isEnrolled
                        ? 'border border-slate-300 text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200'
                        : 'bg-[#F2BA1D] hover:bg-[#e5ae14] text-[#0A1E3D]'
                    }`}
                  >
                    {isBusy
                      ? 'Bajarilmoqda...'
                      : isEnrolled
                        ? 'A’zolikni bekor qilish'
                        : 'Yozilish'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB: ISHONCH QUTISI (ANONIM PSIXOLOG / DIREKTOR)          */}
      {/* ========================================================= */}
      {activeTab === 'trust_box' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0A1E3D] text-[#F2BA1D] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#0A1E3D]">Anonim ishonch qutisi</h2>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  Sinfdagi bezorilik (bulling), tushkunlik yoki sizni qiynayotgan har qanday muammo
                  haqida maktab psixologi, direktori yoki inspektoriga maxfiy xabar yo‘llang.
                </p>
              </div>
            </div>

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
                  setFeedbackMsg(
                    'Murojaatingiz maxfiy tarzda yuborildi. Javobni shu bo‘limda ko‘rasiz.'
                  );
                  setTimeout(() => setFeedbackMsg(null), 5000);
                } catch (err) {
                  setFeedbackMsg(formatFirestoreErrorUz(err));
                } finally {
                  setSubmittingTrust(false);
                }
              }}
              className="space-y-4"
            >
              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <div>
                  <p className="text-xs font-bold text-[#0A1E3D]">Anonim tarzda yuborish</p>
                  <p className="text-[11px] text-slate-500">
                    Yoqilganida ism-familiyangiz va sinfingiz xodimlarda ko‘rinmaydi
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kimga</label>
                <select
                  value={trustRecipient}
                  onChange={(e) => setTrustRecipient(e.target.value as TrustBoxRecipient)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white"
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
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white"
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
                  maxLength={180}
                  value={trustSubject}
                  onChange={(e) => setTrustSubject(e.target.value)}
                  placeholder="Qisqacha sarlavha..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900"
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
                  placeholder="Vaziyatni bemalol va batafsil bayon qiling..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900"
                />
              </div>

              <button
                type="submit"
                disabled={submittingTrust}
                className="w-full py-3 px-4 rounded-xl bg-[#0A1E3D] hover:bg-[#122e5c] text-[#F2BA1D] text-sm font-extrabold disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                {submittingTrust ? 'Yuborilmoqda...' : 'Ishonch qutisiga yuborish'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-bold text-[#0A1E3D]">
              Yuborilgan murojaatlar va javoblar ({trustMessages.length})
            </h3>
            {trustMessages.length === 0 ? (
              <p className="text-sm text-slate-500 py-10 text-center">
                Siz hali Ishonch qutisiga xabar yubormagansiz. Barcha murojaatlaringiz qat’iy maxfiy
                saqlanadi.
              </p>
            ) : (
              <div className="space-y-3">
                {trustMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className="rounded-xl border border-slate-200 p-4 space-y-2 bg-slate-50/70"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#0A1E3D]">
                          {msg.recipientRole === 'psychologist'
                            ? 'Maktab psixologi'
                            : msg.recipientRole === 'director'
                              ? 'Maktab direktori'
                              : 'Profilaktika inspektori'}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-600">{msg.category}</span>
                        {msg.isAnonymous && (
                          <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-semibold">
                            Anonim
                          </span>
                        )}
                      </div>
                      <span
                        className={`font-bold px-2.5 py-0.5 rounded-lg ${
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
                    <h4 className="text-sm font-bold text-slate-900">{msg.subject}</h4>
                    <p className="text-xs text-slate-700 whitespace-pre-line">{msg.message}</p>
                    {msg.replyText && (
                      <div className="p-3 rounded-lg bg-white border border-emerald-200 text-xs text-slate-800">
                        <strong className="text-emerald-800">
                          {msg.repliedByName || 'Mas’ul xodim'} javobi:
                        </strong>{' '}
                        {msg.replyText}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB: MENING YUTUQLARIM (BADGES) & IDUM COIN DO'KONI       */}
      {/* ========================================================= */}
      {activeTab === 'achievements' && (
        <div className="space-y-6">
          {/* IDUM Coin Wallet Banner */}
          <section
            className={`rounded-3xl bg-gradient-to-r from-[#0A1E3D] via-[#102A54] to-[#0A1E3D] p-6 sm:p-7 text-white border shadow-md ${
              newYearMode
                ? 'border-[#93C5FD]/50 shadow-[0_12px_32px_rgba(147,197,253,0.16)]'
                : 'border-[#1E3A6D]'
            }`}
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#F2BA1D]/15 text-[#F2BA1D] text-xs font-bold">
                  {newYearMode ? (
                    <Snowflake className="w-4 h-4 text-sky-200" />
                  ) : (
                    <Coins className="w-4 h-4" />
                  )}
                  131-IDUM Gamifikatsiya Tizimi
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold">
                  Sizning balansingiz:{' '}
                  <span className="text-[#F2BA1D] font-mono-num">
                    {idumCoinSummary.available} IDUM Coin
                  </span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-300">
                  Har bir «5» baho (+10), kun savoli (+5), mentorlik (+10), onlayn test, uyga vazifa (+10), haftalik streak (+25), Yangi yil o‘yini (10 daqiqa = +10), tadbir (+25), kitob (+15), to‘garak (+20) va nishon (+50) tanga olib keladi.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-center shrink-0">
                <div className="rounded-xl bg-white/10 p-3">
                  <p className="text-[11px] text-slate-300">«5» & Vazifa</p>
                  <p className="font-mono-num text-lg font-extrabold text-[#F2BA1D]">
                    +{idumCoinSummary.fromGrades + idumCoinSummary.fromHomeworks}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 p-3">
                  <p className="text-[11px] text-slate-300">Test, Kun & Streak</p>
                  <p className="font-mono-num text-lg font-extrabold text-emerald-300">
                    +{idumCoinSummary.fromTests + idumCoinSummary.fromStreak + idumCoinSummary.fromDailyQuestions}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 p-3">
                  <p className="text-[11px] text-slate-300">Tadbir & Mentor</p>
                  <p className="font-mono-num text-lg font-extrabold text-white">
                    +{idumCoinSummary.fromEvents + idumCoinSummary.fromClubs + idumCoinSummary.fromMentoring}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 p-3">
                  <p className="text-[11px] text-slate-300">Kitob & Nishonlar</p>
                  <p className="font-mono-num text-lg font-extrabold text-emerald-300">
                    +{idumCoinSummary.fromLibrary + idumCoinSummary.fromBadges}
                  </p>
                </div>
                <div className="rounded-xl bg-sky-400/15 border border-sky-300/30 p-3">
                  <p className="text-[11px] text-sky-200">Yangi yil o‘yini</p>
                  <p className="font-mono-num text-lg font-extrabold text-[#F2BA1D]">
                    +{idumCoinSummary.fromWinterGame}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 p-3">
                  <p className="text-[11px] text-slate-300">Sarflangan</p>
                  <p className="font-mono-num text-lg font-extrabold text-amber-200">
                    -{idumCoinSummary.spent}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {newYearGameRewards.length > 0 && (
            <div
              className={`bg-white border rounded-2xl p-5 sm:p-6 space-y-3 ${
                newYearMode ? 'border-[#93C5FD]/55' : 'border-slate-200/90'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#0A1E3D] text-[#F2BA1D] flex items-center justify-center shrink-0">
                    <Gift className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-[#0A1E3D]">
                      Yangi yil o‘yini mukofotlari tarixi
                    </h3>
                    <p className="text-xs text-slate-500">
                      To‘liq 10 daqiqalik yakunlangan o‘yinlar uchun olingan IDUM Coinlar
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-xl bg-[#0A1E3D] text-[#F2BA1D] font-mono-num text-xs font-extrabold shrink-0">
                  +{idumCoinSummary.fromWinterGame} Coin
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {newYearGameRewards.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0A1E3D] font-mono-num">
                        {item.score} ball · {item.caughtCount} ta element
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {new Date(item.completedAtMs).toLocaleString('uz-UZ', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-mono-num text-xs font-extrabold shrink-0">
                      +{item.coinsEarned} Coin
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Kunlik / Haftalik Streak Tracker */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-100 text-[#C69214] flex items-center justify-center shrink-0">
                  <Flame className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#0A1E3D]">
                    Kunlik va Haftalik Streak ({streakSummary.currentStreak} kun 🔥)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Ketma-ket 5 kun 100% davomat va topshiriqlar bajarilganda +25 Bonus IDUM Coin qo‘shiladi
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-3 py-1.5 rounded-xl bg-[#0A1E3D] text-[#F2BA1D] text-xs font-extrabold font-mono-num">
                  +{streakSummary.bonusCoins} Bonus Coin
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold font-mono-num">
                  Rekord: {streakSummary.bestStreak} kun
                </span>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2.5">
              {[1, 2, 3, 4, 5].map((dayNum) => {
                const done = dayNum <= streakSummary.cycleProgress;
                return (
                  <div
                    key={dayNum}
                    className={`rounded-xl border p-3 text-center ${
                      done
                        ? 'bg-amber-50 border-amber-300 text-[#0A1E3D]'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    <p className="text-lg">{done ? '🔥' : '⚪'}</p>
                    <p className="font-mono-num text-xs font-bold mt-1">{dayNum}-kun</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4 Badges Grid */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0A1E3D] flex items-center gap-2">
                <Medal className="w-5 h-5 text-[#C69214]" />
                Mening yutuqlarim (Nishonlar)
              </h3>
              <span className="text-xs font-bold text-slate-600">
                {idumCoinSummary.earnedBadgesCount} / {studentBadges.length} qo‘lga kiritilgan
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              {studentBadges.map((b) => (
                <div
                  key={b.id}
                  className={`rounded-2xl border p-4 space-y-2 transition-all ${
                    b.earned
                      ? 'bg-gradient-to-br from-amber-50 to-orange-50/70 border-amber-300 shadow-xs'
                      : 'bg-slate-50 border-slate-200 opacity-80'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        b.earned
                          ? 'bg-[#0A1E3D] text-[#F2BA1D]'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      <Award className="w-5 h-5" />
                    </div>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                        b.earned
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {b.earned ? 'Olingan (+50)' : 'Jarayonda'}
                    </span>
                  </div>
                  <h4 className="font-extrabold text-sm text-[#0A1E3D]">{b.title}</h4>
                  <p className="text-xs text-slate-600 leading-snug">{b.description}</p>
                  <p className="text-[11px] font-mono-num font-semibold text-slate-700 pt-1">
                    Holat: {b.progress}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Rewards Store + My Redemptions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-4">
              <h3 className="text-base font-bold text-[#0A1E3D] flex items-center gap-2">
                <Gift className="w-5 h-5 text-[#C69214]" />
                IDUM Coin sovg‘alar do‘koni ({effectiveRewardItems.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {effectiveRewardItems.map((item: RewardItem) => {
                  const stockLeft = typeof item.stock === 'number' ? item.stock : 99;
                  const outOfStock = stockLeft <= 0;
                  const canAfford = idumCoinSummary.available >= item.costCoins;
                  const isBusy = redeemingRewardId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2">
                        {item.imageUrl && (
                          <div className="aspect-[16/10] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-num text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#0A1E3D] text-[#F2BA1D]">
                            {item.costCoins} Coin
                          </span>
                          {typeof item.stock === 'number' && (
                            <span
                              className={`font-mono-num text-[11px] font-bold ${
                                outOfStock ? 'text-red-600' : 'text-slate-500'
                              }`}
                            >
                              {outOfStock ? 'Tugagan' : `${stockLeft} dona mavjud`}
                            </span>
                          )}
                        </div>
                        <h4 className="font-bold text-sm text-[#0A1E3D]">{item.title}</h4>
                        <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford || isBusy || outOfStock}
                        onClick={async () => {
                          setRedeemingRewardId(item.id);
                          try {
                            await redeemRewardCoin({
                              student: profile,
                              reward: item,
                              availableCoins: idumCoinSummary.available,
                            });
                            setFeedbackMsg(
                              `«${item.title}» uchun buyurtma yuborildi! Maktab kutubxonasi/administratsiyasidan olishingiz mumkin.`
                            );
                            setTimeout(() => setFeedbackMsg(null), 5000);
                          } catch (err) {
                            setFeedbackMsg(formatFirestoreErrorUz(err));
                          } finally {
                            setRedeemingRewardId(null);
                          }
                        }}
                        className={`w-full py-2.5 px-3 rounded-xl text-xs font-extrabold transition-colors ${
                          outOfStock
                            ? 'bg-red-50 text-red-500 cursor-not-allowed'
                            : canAfford
                              ? 'bg-[#F2BA1D] hover:bg-[#e5ae14] text-[#0A1E3D]'
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {outOfStock
                          ? 'Sovg‘a tugagan'
                          : isBusy
                            ? 'Buyurtma qilinmoqda...'
                            : canAfford
                              ? 'Coin evaziga olish'
                              : `Yana ${item.costCoins - idumCoinSummary.available} Coin kerak`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-4">
              <h3 className="text-base font-bold text-[#0A1E3D]">
                Sovg‘a buyurtmalarim ({rewardRedemptions.length})
              </h3>
              {rewardRedemptions.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  Hozircha coin evaziga sovg‘a buyurtma qilinmagan.
                </p>
              ) : (
                <div className="space-y-3">
                  {rewardRedemptions.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl border border-slate-200 p-3.5 space-y-1.5 bg-slate-50/70"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-slate-900">{r.rewardTitle}</span>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                            r.status === 'fulfilled'
                              ? 'bg-emerald-100 text-emerald-800'
                              : r.status === 'cancelled'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {r.status === 'fulfilled'
                            ? 'Topshirildi'
                            : r.status === 'cancelled'
                              ? 'Bekor qilindi'
                              : 'Tayyorlanmoqda'}
                        </span>
                      </div>
                      <p className="text-xs font-mono-num text-[#C69214] font-bold">
                        {r.costCoins} IDUM Coin
                      </p>
                      {r.adminNote && <p className="text-xs text-slate-600">{r.adminNote}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* MENING PORTFELIM: OLIMPIADA YUTUQLARI VA SERTIFIKATLAR */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-base font-bold text-[#0A1E3D] flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-[#C69214]" />
                  Mening portfelim — Sertifikat qo‘shish
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tuman, shahar, respublika va xalqaro olimpiada hamda tanlov sertifikatlaringizni jamlang
                </p>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSavingCert(true);
                  try {
                    await createStudentCertificate({
                      student: profile,
                      title: certTitle,
                      subject: certSubject,
                      olympiadLevel: certLevel,
                      place: certPlace,
                      issuedDate: certDate,
                      issuer: certIssuer,
                      certificateNumber: certNumber,
                    });
                    setCertTitle('');
                    setCertIssuer('');
                    setCertNumber('');
                    setFeedbackMsg('Olimpiada sertifikati portfelingizga muvaffaqiyatli qo‘shildi!');
                    setTimeout(() => setFeedbackMsg(null), 5000);
                  } catch (err) {
                    setFeedbackMsg(formatFirestoreErrorUz(err));
                  } finally {
                    setSavingCert(false);
                  }
                }}
                className="space-y-3"
              >
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Olimpiada / Tanlov nomi
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={200}
                    value={certTitle}
                    onChange={(e) => setCertTitle(e.target.value)}
                    placeholder="Masalan: Al-Xorazmiy nomidagi matematika olimpiadasi"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Fan</label>
                    <input
                      type="text"
                      required
                      value={certSubject}
                      onChange={(e) => setCertSubject(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Bosqich</label>
                    <select
                      value={certLevel}
                      onChange={(e) => setCertLevel(e.target.value as OlympiadLevel)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 bg-white"
                    >
                      <option value="Maktab">Maktab</option>
                      <option value="Tuman">Tuman</option>
                      <option value="Shahar / Viloyat">Shahar / Viloyat</option>
                      <option value="Respublika">Respublika</option>
                      <option value="Xalqaro">Xalqaro</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">O‘rin / Natija</label>
                    <input
                      type="text"
                      required
                      value={certPlace}
                      onChange={(e) => setCertPlace(e.target.value)}
                      placeholder="1-o‘rin / Oltin medal"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Sana</label>
                    <input
                      type="date"
                      required
                      value={certDate}
                      onChange={(e) => setCertDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Beruvchi tashkilot</label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={certIssuer}
                      onChange={(e) => setCertIssuer(e.target.value)}
                      placeholder="Maktabgacha va maktab ta’limi"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Sertifikat № (ixtiyoriy)</label>
                    <input
                      type="text"
                      value={certNumber}
                      onChange={(e) => setCertNumber(e.target.value)}
                      placeholder="UZ-2026-0142"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={savingCert}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#0A1E3D] hover:bg-[#132d59] text-[#F2BA1D] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  {savingCert ? 'Saqlanmoqda...' : 'Portfelga qo‘shish'}
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-4">
              <h3 className="text-base font-bold text-[#0A1E3D]">
                Mening portfelim ({certificates.length} ta sertifikat)
              </h3>
              {certificates.length === 0 ? (
                <p className="text-sm text-slate-500 py-10 text-center">
                  Hozircha olimpiada va tanlov sertifikatlari kiritilmagan.
                </p>
              ) : (
                <div className="space-y-3">
                  {certificates.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl border border-slate-200 p-4 bg-slate-50/70 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="font-bold px-2 py-0.5 rounded bg-[#0A1E3D] text-[#F2BA1D]">
                            {c.olympiadLevel}
                          </span>
                          <span className="font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                            {c.place}
                          </span>
                          <span className="font-semibold text-slate-700">{c.subject}</span>
                          <span className="font-mono-num text-slate-500">{c.issuedDate}</span>
                          {c.verifiedByStaff && (
                            <span className="inline-flex items-center gap-1 font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded">
                              <ShieldCheck className="w-3 h-3" /> Tasdiqlangan
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm font-bold text-slate-900">{c.title}</h4>
                        <p className="text-xs text-slate-600">
                          {c.issuer}
                          {c.certificateNumber ? ` · № ${c.certificateNumber}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={deletingCertId === c.id}
                        onClick={async () => {
                          setDeletingCertId(c.id);
                          try {
                            await deleteStudentCertificate(profile, c);
                          } catch (err) {
                            setFeedbackMsg(formatFirestoreErrorUz(err));
                          } finally {
                            setDeletingCertId(null);
                          }
                        }}
                        className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                        title="O‘chirish"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 7A-1: MILLIY SERTIFIKAT SIMULYATORI (9–11-SINFLAR)    */}
      {/* ========================================================= */}
      {activeTab === 'milliy_sertifikat' && (
        <MilliySertifikatSimulator
          student={profile}
          attempts={certificateAttempts}
          onNotify={(msg) => {
            setFeedbackMsg(msg);
            setTimeout(() => setFeedbackMsg(null), 5000);
          }}
        />
      )}

      {/* ========================================================= */}
      {/* TAB 7A-2: YORDAM MARKAZI (TENGLOSH MENTORLIK)             */}
      {/* ========================================================= */}
      {activeTab === 'mentoring' && (
        <StudentMentoringCenter
          student={profile}
          requests={mentorRequests}
          answers={mentorAnswers}
          onNotify={(msg) => {
            setFeedbackMsg(msg);
            setTimeout(() => setFeedbackMsg(null), 5000);
          }}
        />
      )}

      {/* ========================================================= */}
      {/* TAB 7B: QO‘SHIMCHA DARSLAR (KONSULTATSIYA BOOKING)        */}
      {/* ========================================================= */}
      {activeTab === 'consultations' && (() => {
        const subjects = Array.from(new Set(consultationSlots.map((s) => s.subject))).sort();
        const visibleSlots =
          consultationSubjectFilter === 'all'
            ? consultationSlots
            : consultationSlots.filter((s) => s.subject === consultationSubjectFilter);
        return (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[#0A1E3D] flex items-center gap-2">
                  <CalendarPlus className="w-5 h-5 text-[#C69214]" />
                  Qo‘shimcha darslar va konsultatsiyalar
                </h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  O‘qituvchilarning bo‘sh soatlariga bir bosishda yoziling va individual yordam oling
                </p>
              </div>
              {subjects.length > 0 && (
                <select
                  value={consultationSubjectFilter}
                  onChange={(e) => setConsultationSubjectFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white text-slate-800 self-start"
                >
                  <option value="all">Barcha fanlar ({consultationSlots.length})</option>
                  {subjects.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {visibleSlots.length === 0 ? (
              <div className="bg-white border border-slate-200/90 rounded-2xl p-12 text-center">
                <CalendarPlus className="w-9 h-9 text-slate-300 mx-auto mb-2.5" />
                <p className="text-base font-semibold text-slate-700">
                  Hozircha e’lon qilingan qo‘shimcha darslar mavjud emas.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {visibleSlots.map((slot) => {
                  const isBooked = myBookedSlotIds.has(slot.id);
                  const remaining = Math.max(0, slot.maxCapacity - (slot.bookedCount || 0));
                  const isFull = remaining === 0;
                  const isBusy = busySlotId === slot.id;
                  return (
                    <div
                      key={slot.id}
                      className={`bg-white rounded-2xl border p-5 flex flex-col justify-between gap-4 shadow-xs ${
                        isBooked ? 'border-emerald-300 bg-emerald-50/20' : 'border-slate-200/90'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold px-2.5 py-1 rounded-lg bg-[#0A1E3D] text-[#F2BA1D]">
                            {slot.subject}
                          </span>
                          <span
                            className={`font-mono-num text-xs font-bold ${
                              isFull ? 'text-red-600' : 'text-emerald-700'
                            }`}
                          >
                            {isFull ? 'Joy qolmadi' : `${remaining} / ${slot.maxCapacity} bo‘sh joy`}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900">{slot.topic}</h3>
                        <p className="text-xs font-medium text-slate-700">
                          Ustoz: {slot.teacherName}
                        </p>
                        <p className="text-xs font-mono-num text-slate-500">
                          {slot.date} · {slot.startTime}–{slot.endTime} · {formatRoomLabel(slot.room)}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={isBusy || (!isBooked && isFull)}
                        onClick={() => handleToggleConsultationBooking(slot)}
                        className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold transition-colors disabled:opacity-50 ${
                          isBooked
                            ? 'bg-white border border-red-300 text-red-700 hover:bg-red-50'
                            : isFull
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                              : 'bg-[#0A1E3D] hover:bg-[#133568] text-[#F2BA1D]'
                        }`}
                      >
                        {isBusy
                          ? 'Saqlanmoqda...'
                          : isBooked
                            ? 'Bekor qilish (Yozilgan)'
                            : isFull
                              ? 'Joylar to‘lgan'
                              : 'Yozilish (Band qilish)'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* ========================================================= */}
      {/* TAB 7C: «SINF HAYOTI» LENTASI (CLASS STORIES)            */}
      {/* ========================================================= */}
      {activeTab === 'stories' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6">
            <h2 className="text-xl font-bold text-[#0A1E3D] flex items-center gap-2">
              <Camera className="w-5 h-5 text-[#C69214]" />
              «Sinf hayoti» lentasi
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Sinfdagi tadbirlar, g‘alabalar va qiziqarli lahzalar — ❤️ yoki 👏 bilan qo‘llab-quvvatlang
            </p>
          </div>

          {classStories.length === 0 ? (
            <div className="bg-white border border-slate-200/90 rounded-2xl p-12 text-center">
              <Camera className="w-9 h-9 text-slate-300 mx-auto mb-2.5" />
              <p className="text-base font-semibold text-slate-700">
                Hozircha sinf hayoti postlari joylanmagan.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {classStories.map((story) => {
                const myReact = reactionByStoryId.get(story.id);
                return (
                  <div
                    key={story.id}
                    className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden flex flex-col justify-between"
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
                      <div className="p-5 space-y-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="px-2.5 py-0.5 rounded-md bg-[#0A1E3D] text-[#F2BA1D] font-bold">
                            {story.className}
                          </span>
                          <span className="font-bold text-[#C69214]">{story.category}</span>
                          <span className="text-slate-500">· {story.authorName}</span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900">{story.title}</h3>
                        <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                          {story.content}
                        </p>
                      </div>
                    </div>
                    <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center gap-2.5">
                      <button
                        type="button"
                        disabled={storyReactionBusyId === `${story.id}_heart`}
                        onClick={() => handleToggleStoryReaction(story, 'heart')}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                          myReact?.heart
                            ? 'bg-rose-50 border-rose-300 text-rose-700'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-rose-50/60'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${myReact?.heart ? 'fill-rose-500 text-rose-500' : ''}`} />
                        ❤️ <span className="font-mono-num">{story.heartCount || 0}</span>
                      </button>
                      <button
                        type="button"
                        disabled={storyReactionBusyId === `${story.id}_clap`}
                        onClick={() => handleToggleStoryReaction(story, 'clap')}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                          myReact?.clap
                            ? 'bg-amber-50 border-amber-300 text-amber-800'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-amber-50/60'
                        }`}
                      >
                        👏 <span className="font-mono-num">{story.clapCount || 0}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* CHAT PANELI (O‘NG TOMONDAN CHIQADIGAN IXCHAM DRAWER)       */}
      {/* ========================================================= */}
      <StudentChatWorkspace
        isOpen={chatDrawerOpen}
        onClose={() => setChatDrawerOpen(false)}
        profile={profile}
        schoolClass={schoolClass}
        classMessages={classChatMessages}
        homeroomMessages={homeroomChatMessages}
        trustMessages={trustMessages}
        readStates={chatReadStates}
        onFeedback={(msg) => {
          setFeedbackMsg(msg);
          setTimeout(() => setFeedbackMsg(null), 5000);
        }}
        onOpenTeacherProfile={(teacherUid) => {
          const matched = teachers.find((t) => t.uid === teacherUid);
          setProfileLookup({
            uid: teacherUid,
            fallback: matched
              ? {
                  uid: matched.uid,
                  firstName: matched.firstName,
                  lastName: matched.lastName,
                  role: 'teacher',
                  subject: matched.subject,
                }
              : {
                  uid: teacherUid,
                  firstName: schoolClass?.homeroomTeacherName || 'Sinf rahbari',
                  lastName: '',
                  role: 'teacher',
                },
          });
        }}
        onOpenStudentProfile={(studentUid) => {
          const matched = rankings.find((r) => r.studentId === studentUid);
          setProfileLookup({
            uid: studentUid,
            fallback: matched
              ? {
                  uid: matched.studentId,
                  firstName: matched.firstName,
                  lastName: matched.lastName,
                  role: 'student',
                  className: matched.className,
                }
              : {
                  uid: studentUid,
                  role: 'student',
                  className: classLabel,
                },
          });
        }}
      />

      {/* ========================================================= */}
      {/* TAB 8: PROFIL (MA'LUMOTLAR, BILDIRISHNOMALAR, XULQ, USTOZ) */}
      {/* ========================================================= */}
      {activeTab === 'profile' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#0A1E3D]">Shaxsiy kabinet va bo‘limlar</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {classLabel} sinf o‘quvchisi · {profile.login || profile.email}
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-xl text-xs self-start lg:self-center">
              {(
                [
                  { id: 'info', label: 'Shaxsiy profil' },
                  { id: 'notifications', label: `Bildirishnomalar (${unreadCount})` },
                  { id: 'behavior', label: 'Xulq-atvor va e’tiroz' },
                  { id: 'teachers', label: 'O‘qituvchilar' },
                ] as const
              ).map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setProfileSubTab(sub.id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap ${
                    profileSubTab === sub.id
                      ? 'bg-white text-[#0A1E3D] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>
          </div>

          {profileSubTab === 'info' && (
            <ProfilePanel
              currentUserAccount={profile}
              viewProfile={toOwnViewableProfile(profile)}
              isOwnProfile={true}
              extraStudentContent={
                <div className="space-y-6">
                  <StudentQrPassportCard
                    profile={profile}
                    averageScore={avgNumeric}
                    totalCoins={idumCoinSummary.available}
                    orderNumber={roster?.orderNumber}
                    certificatesCount={certificates.length}
                    homeroomTeacherName={schoolClass?.homeroomTeacherName}
                    academicYear={schoolClass?.academicYear}
                    room={schoolClass?.room}
                  />

                  <div className="grid grid-cols-1 gap-6">

                    <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-6 space-y-4">
                      <h3 className="text-base font-bold text-[#0A1E3D]">Akademik va intizom ko‘rsatkichi</h3>
                      <div className="grid grid-cols-2 gap-3.5">
                        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
                          <p className="text-xs text-slate-500">O‘rtacha ball</p>
                          <p className="font-mono-num text-2xl font-bold text-[#0A1E3D] mt-1">
                            {avgScoreFormatted}
                          </p>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
                          <p className="text-xs text-slate-500">Davomat darajasi</p>
                          <p className="font-mono-num text-2xl font-bold text-emerald-700 mt-1">
                            {attendanceStats.rate}%
                          </p>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
                          <p className="text-xs text-slate-500">Qizil ogohlantirishlar</p>
                          <p
                            className={`font-mono-num text-2xl font-bold mt-1 ${
                              redFlagsCount >= 3 ? 'text-red-600' : 'text-slate-900'
                            }`}
                          >
                            {redFlagsCount} / 3
                          </p>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
                          <p className="text-xs text-slate-500">Tadbirlarim</p>
                          <p className="font-mono-num text-2xl font-bold text-[#0A1E3D] mt-1">
                            {myEventRegs.length} ta
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              }
            />
          )}

          {profileSubTab === 'notifications' && (
            <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-6">
              <div className="flex items-center gap-2 mb-4">
                <Bell className="w-5 h-5 text-[#0A1E3D]" />
                <h3 className="text-lg font-bold text-[#0A1E3D]">Bildirishnomalar</h3>
              </div>
              {notifications.length === 0 ? (
                <p className="text-sm text-slate-500 py-10 text-center">Yangi bildirishnomalar yo‘q.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {notifications.map((n) => (
                    <div key={n.id} className="py-4 flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-[#0A1E3D] shrink-0" />
                          <p className="text-sm font-bold text-slate-900">{n.title}</p>
                          {!n.isRead && (
                            <span className="text-xs font-semibold text-[#C69214]">· Yangi</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-700">{n.message}</p>
                      </div>
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={() => markNotificationRead(n)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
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

          {profileSubTab === 'behavior' && (
            <div className="space-y-5">
              <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-6">
                <h3 className="text-lg font-bold text-[#0A1E3D] mb-1">Xulq-atvor tarixi</h3>
                <p className="text-xs text-slate-500 mb-4">
                  O‘qituvchilar tomonidan kiritilgan ogohlantirish va rag‘batlantirish yozuvlari
                </p>
                {behaviors.length === 0 ? (
                  <p className="text-sm text-slate-500 py-8 text-center">
                    Xulq-atvor bo‘yicha yozuvlar mavjud emas.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {behaviors.map((b) => (
                      <div
                        key={b.id}
                        className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-sm">
                            {b.severity === 'red_flag' ? (
                              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                            ) : b.severity === 'warning' ? (
                              <Flag className="w-4 h-4 text-amber-600 shrink-0" />
                            ) : (
                              <Award className="w-4 h-4 text-emerald-600 shrink-0" />
                            )}
                            <span
                              className={`font-bold ${
                                b.severity === 'red_flag'
                                  ? 'text-red-700'
                                  : b.severity === 'warning'
                                    ? 'text-amber-800'
                                    : 'text-emerald-700'
                              }`}
                            >
                              {b.severity === 'red_flag'
                                ? 'Qizil ogohlantirish belgisi'
                                : b.severity === 'warning'
                                  ? 'Ogohlantirish'
                                  : 'Ijobiy xulq-atvor'}
                            </span>
                            <span className="text-slate-400">·</span>
                            <span className="font-mono-num text-xs text-slate-500">{b.date}</span>
                          </div>
                          <p className="text-sm text-slate-800">{b.reason}</p>
                          <p className="text-xs text-slate-500">O‘qituvchi: {b.teacherName}</p>
                        </div>

                        {b.severity !== 'positive' && (
                          <div className="shrink-0">
                            {b.status === 'active' ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setAppealTarget({
                                    type: 'behavior',
                                    id: b.id,
                                    summary: `${
                                      b.severity === 'red_flag' ? 'Qizil belgi' : 'Ogohlantirish'
                                    } (${b.date}): ${b.reason}`,
                                    teacherId: b.teacherId,
                                    teacherName: b.teacherName,
                                  })
                                }
                                className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                              >
                                E’tiroz bildirish
                              </button>
                            ) : (
                              <span className="text-xs font-medium text-slate-500">
                                {b.status === 'appealed' ? 'E’tiroz kutilmoqda' : 'Yechilgan'}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-6">
                <h3 className="text-base font-bold text-[#0A1E3D] mb-4">Yuborilgan e’tirozlarim</h3>
                {appeals.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">
                    Siz hali e’tiroz yubormagansiz.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {appeals.map((a) => (
                      <div key={a.id} className="py-3.5 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-900">{a.targetSummary}</p>
                          <span
                            className={`text-xs font-bold ${
                              a.status === 'approved'
                                ? 'text-emerald-700'
                                : a.status === 'rejected'
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                            }`}
                          >
                            {a.status === 'approved'
                              ? 'Qanoatlantirildi'
                              : a.status === 'rejected'
                                ? 'Rad etildi'
                                : 'Ko‘rib chiqilmoqda'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700">Sabab: {a.reason}</p>
                        <p className="text-xs text-slate-500">
                          Mas’ul o‘qituvchi: {a.teacherName}
                          {a.resolutionNote ? ` · Javob: ${a.resolutionNote}` : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {profileSubTab === 'teachers' && (
            <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-[#0A1E3D] flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#C69214]" />
                    O‘qituvchilar ro‘yxati
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Maktab o‘qituvchilari, fanlari va rasmiy Telegram manzillari
                  </p>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={teacherSearch}
                    onChange={(e) => setTeacherSearch(e.target.value)}
                    placeholder="Ism yoki fan bo‘yicha qidirish..."
                    className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-900"
                  />
                </div>
              </div>

              {filteredTeachers.length === 0 ? (
                <p className="text-sm text-slate-500 py-10 text-center">
                  O‘qituvchilar ro‘yxati topilmadi.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredTeachers.map((t) => {
                    const tgUrl = formatTelegramUrl(t.telegram);
                    return (
                      <div
                        key={t.uid}
                        className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3 bg-slate-50/50"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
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
                              className="text-sm font-bold text-slate-900 hover:text-[#0A1E3D] hover:underline text-left"
                            >
                              {t.firstName} {t.lastName}
                            </button>
                            <p className="text-xs text-[#0A1E3D] font-semibold mt-0.5">{t.subject}</p>
                          </div>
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
                            className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold text-[#0A1E3D] hover:bg-slate-100 shrink-0"
                          >
                            Profil
                          </button>
                        </div>
                        <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between">
                          <span className="text-xs text-slate-500">Telegram:</span>
                          {tgUrl ? (
                            <a
                              href={tgUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0A1E3D] hover:underline"
                            >
                              <span>{t.telegram}</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400">Ko‘rsatilmagan</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* RIGHT-SIDE EVENT DETAIL DRAWER                            */}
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

              {(() => {
                const totalUsed = liveSelectedEvent.registeredCount || 0;
                const totalCap = liveSelectedEvent.totalCapacity || 1;
                const totalPct = Math.min(100, Math.round((totalUsed / totalCap) * 100));
                const myClassId = profile.classId || '';
                const classUsed = (liveSelectedEvent.classCounts || {})[myClassId] || 0;
                const classCap = liveSelectedEvent.perClassLimit || 1;
                const classPct = Math.min(100, Math.round((classUsed / classCap) * 100));

                return (
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-3">
                    <div>
                      <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                        <span>Umumiy o‘rinlar</span>
                        <span className="font-mono-num">
                          {totalUsed} / {totalCap}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full bg-[#0A1E3D] rounded-full transition-all"
                          style={{ width: `${totalPct}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                        <span>{classLabel} sinfi uchun limit</span>
                        <span className="font-mono-num">
                          {classUsed} / {classCap}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full bg-[#F2BA1D] rounded-full transition-all"
                          style={{ width: `${classPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div>
                <h5 className="text-xs font-bold text-slate-500 mb-1.5">Tadbir haqida</h5>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {liveSelectedEvent.description}
                </p>
              </div>

              {eventActionError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{eventActionError}</span>
                </div>
              )}
            </div>

            <div className="p-5 border-t border-slate-200 bg-slate-50/70">
              {(() => {
                const isRegistered = registeredEventIds.has(liveSelectedEvent.id);
                const isTotalFull =
                  (liveSelectedEvent.registeredCount || 0) >= liveSelectedEvent.totalCapacity;
                const classUsed =
                  (liveSelectedEvent.classCounts || {})[profile.classId || ''] || 0;
                const isClassFull = classUsed >= liveSelectedEvent.perClassLimit;
                const disabled =
                  isRegistered ||
                  isTotalFull ||
                  isClassFull ||
                  !profile.classId ||
                  registeringEventId === liveSelectedEvent.id;

                let label = 'Qatnashish';
                if (registeringEventId === liveSelectedEvent.id) label = 'Ro‘yxatga olinmoqda...';
                else if (isRegistered) label = 'Siz ro‘yxatdan o‘tgansiz';
                else if (isTotalFull) label = 'Umumiy o‘rinlar to‘lgan';
                else if (isClassFull) label = `${classLabel} sinfi limiti to‘lgan`;

                return (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => handleRegisterForEvent(liveSelectedEvent)}
                    className={`w-full py-3 px-4 rounded-xl text-sm font-bold transition-colors ${
                      isRegistered
                        ? 'bg-emerald-700 text-white cursor-default'
                        : disabled
                          ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                          : 'bg-[#F2BA1D] hover:bg-[#e5ad12] text-[#0A1E3D]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })()}
            </div>
          </aside>
        </div>
      )}

      {/* ========================================================= */}
      {/* FULL NEWS DETAIL MODAL                                    */}
      {/* ========================================================= */}
      {selectedNews && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <p className="text-xs font-mono-num text-slate-500">
                {selectedNews.category} · {selectedNews.publishedDate}
              </p>
              <button
                type="button"
                onClick={() => setSelectedNews(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="aspect-[16/9] rounded-xl overflow-hidden bg-slate-100">
                <img
                  src={selectedNews.imageUrl || campusFallbackImg}
                  alt={selectedNews.title}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    if (e.currentTarget.src !== campusFallbackImg) {
                      e.currentTarget.src = campusFallbackImg;
                    }
                  }}
                  className="w-full h-full object-cover"
                />
              </div>
              <h3 className="text-2xl font-bold text-[#0A1E3D]">{selectedNews.title}</h3>
              <p className="text-xs text-slate-500">Muallif: {selectedNews.authorName}</p>
              <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line pt-2 border-t border-slate-100">
                {selectedNews.content}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* APPEAL MODAL                                              */}
      {/* ========================================================= */}
      {appealTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#0A1E3D]">E’tiroz bildirish</h3>
              <button
                type="button"
                onClick={() => setAppealTarget(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3 mb-4">
              {appealTarget.summary}
            </p>
            <form onSubmit={handleSubmitAppeal} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  E’tiroz sababini batafsil yozing
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={3}
                  maxLength={600}
                  value={appealReason}
                  onChange={(e) => setAppealReason(e.target.value)}
                  placeholder="Masalan: Darsda qatnashgan edim va barcha topshiriqlarni bajardim..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setAppealTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={submittingAppeal}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0A1E3D] text-white text-sm font-semibold hover:bg-blue-900 disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  {submittingAppeal ? 'Yuborilmoqda...' : 'Yuborish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* E-KUTUBXONA READER + 3-QUESTION QUIZ MODAL                */}
      {/* ========================================================= */}
      {liveReadingBook && (() => {
        const book = liveReadingBook;
        const isAlreadyRead = readBookIds.has(book.id);
        const myReservation = activeReservationByBookId.get(book.id);
        const totalCopies = typeof book.totalCopies === 'number' ? Math.max(0, book.totalCopies) : 5;
        const baseReserved = typeof book.reservedCount === 'number' ? Math.max(0, book.reservedCount) : 0;
        const effectiveReserved = myReservation ? Math.max(baseReserved, 1) : baseReserved;
        const availableCopies = Math.max(0, totalCopies - effectiveReserved);
        const chapters =
          book.chaptersSummary && book.chaptersSummary.length > 0
            ? book.chaptersSummary
            : BOOK_READER_SUMMARIES[book.id] || [];
        const quizQuestions = getBookMiniQuiz(book);
        const isInlinePdf =
          book.sourceType === 'upload' ||
          book.pdfUrl.startsWith('data:application/pdf') ||
          book.pdfUrl.toLowerCase().includes('.pdf');

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-[#0A1E3D] text-white">
                <div className="min-w-0 pr-4">
                  <p className="text-[11px] font-bold text-[#F2BA1D]">
                    {book.subject} · {book.gradeLabel}
                  </p>
                  <h3 className="text-base sm:text-lg font-bold truncate">{book.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setReadingBook(null)}
                  className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    Muallif: <strong className="text-slate-800">{book.author}</strong> · Hajmi:{' '}
                    <span className="font-mono-num">{book.pagesCount} bet</span>
                  </span>
                  <span
                    className={`font-mono-num font-bold px-2.5 py-1 rounded-lg ${
                      availableCopies > 0
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-red-50 text-red-700'
                    }`}
                  >
                    Maktab kutubxonasida mavjud: {availableCopies} dona
                  </span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{book.description}</p>

                {readingPdfTarget && isInlinePdf ? (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-[#C69214]" />
                      PDF hujjatni o‘qish
                    </h4>
                    <iframe
                      title={book.title}
                      src={readingPdfTarget.url}
                      className="w-full h-[360px] sm:h-[420px] rounded-xl border border-slate-200 bg-slate-100"
                    />
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0A1E3D]">Rasmiy PDF va kitob havolasi</p>
                      <p className="text-xs text-slate-600 truncate mt-0.5">{book.pdfUrl}</p>
                    </div>
                    {readingPdfTarget && (
                      <a
                        href={readingPdfTarget.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0A1E3D] text-[#F2BA1D] text-xs font-bold hover:bg-[#122e5c] whitespace-nowrap shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        PDF manbani ochish
                      </a>
                    )}
                  </div>
                )}

                {chapters.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <h4 className="text-sm font-bold text-[#0A1E3D]">
                      Asosiy boblar va qisqa konspekt:
                    </h4>
                    {chapters.map((chapter, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-800"
                      >
                        {chapter}
                      </div>
                    ))}
                  </div>
                )}

                {/* +15 IDUM COIN MINI-QUIZ (3 QUESTIONS) */}
                <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 sm:p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-extrabold text-[#0A1E3D] flex items-center gap-1.5">
                        <Coins className="w-4 h-4 text-[#C69214]" />
                        Bilimni tekshirish: 3 ta qisqa savol (+15 IDUM Coin)
                      </h4>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {isAlreadyRead
                          ? 'Siz ushbu kitobni muvaffaqiyatli o‘qib, +15 IDUM Coin olgansiz.'
                          : 'Kitob va konspektni o‘qib bo‘lgach, 3 ta tekshiruv savolidan kamida 2 tasiga to‘g‘ri javob bering.'}
                      </p>
                    </div>
                    {!showBookQuiz && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowBookQuiz(true);
                          setBookQuizAnswers([-1, -1, -1]);
                          setBookQuizResult(null);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-[#0A1E3D] text-[#F2BA1D] text-xs font-extrabold hover:bg-[#122e5c] whitespace-nowrap shrink-0"
                      >
                        {isAlreadyRead
                          ? 'Savollarni qayta ko‘rish'
                          : 'O‘qib bo‘ldim · Testni boshlash (+15 Coin)'}
                      </button>
                    )}
                  </div>

                  {showBookQuiz && (
                    <div className="space-y-3 pt-1">
                      {quizQuestions.map((q, qIdx) => (
                        <div
                          key={qIdx}
                          className="rounded-xl bg-white border border-slate-200 p-3.5 space-y-2"
                        >
                          <p className="text-xs font-bold text-[#0A1E3D]">
                            {qIdx + 1}. {q.question}
                          </p>
                          <div className="space-y-1.5">
                            {q.options.map((opt, oIdx) => {
                              const selected = bookQuizAnswers[qIdx] === oIdx;
                              const showCorrect =
                                bookQuizResult && oIdx === q.correctIndex;
                              const showWrong =
                                bookQuizResult && selected && oIdx !== q.correctIndex;
                              return (
                                <button
                                  key={oIdx}
                                  type="button"
                                  disabled={Boolean(bookQuizResult)}
                                  onClick={() =>
                                    setBookQuizAnswers((prev) =>
                                      prev.map((v, idx) => (idx === qIdx ? oIdx : v))
                                    )
                                  }
                                  className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                                    showCorrect
                                      ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-bold'
                                      : showWrong
                                        ? 'bg-red-50 border-red-400 text-red-900 font-bold'
                                        : selected
                                          ? 'bg-[#0A1E3D] border-[#0A1E3D] text-[#F2BA1D] font-bold'
                                          : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}

                      {bookQuizResult ? (
                        <div
                          className={`rounded-xl p-3.5 text-xs font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-2 border ${
                            bookQuizResult.passed
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                              : 'bg-red-50 border-red-200 text-red-900'
                          }`}
                        >
                          <span>
                            {bookQuizResult.passed
                              ? bookQuizResult.awarded
                                ? `Ajoyib! ${quizQuestions.length} tadan ${bookQuizResult.score} ta to‘g‘ri javob — +15 IDUM Coin hisobingizga qo‘shildi.`
                                : `Natija: ${quizQuestions.length} tadan ${bookQuizResult.score} ta to‘g‘ri javob.`
                              : `${quizQuestions.length} tadan ${bookQuizResult.score} ta to‘g‘ri. +15 IDUM Coin olish uchun kamida 2 ta savolga to‘g‘ri javob bering.`}
                          </span>
                          {!bookQuizResult.passed && (
                            <button
                              type="button"
                              onClick={() => {
                                setBookQuizAnswers([-1, -1, -1]);
                                setBookQuizResult(null);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-white border border-red-300 text-red-800 font-bold shrink-0"
                            >
                              Qayta urinib ko‘rish
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={
                              submittingBookQuiz ||
                              bookQuizAnswers.slice(0, quizQuestions.length).some((a) => a < 0)
                            }
                            onClick={handleSubmitBookQuiz}
                            className="px-4 py-2.5 rounded-xl bg-[#0A1E3D] text-[#F2BA1D] text-xs font-extrabold hover:bg-[#122e5c] disabled:opacity-50"
                          >
                            {submittingBookQuiz
                              ? 'Tekshirilmoqda...'
                              : isAlreadyRead
                                ? 'Javoblarni tekshirish'
                                : 'Javoblarni tekshirish va +15 Coin olish'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {readingPdfTarget && (
                    <a
                      href={readingPdfTarget.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0A1E3D] text-[#F2BA1D] text-xs font-extrabold hover:bg-[#122e5c]"
                    >
                      <ExternalLink className="w-4 h-4" />
                      To‘liq PDF nusxasini ochish
                    </a>
                  )}
                  {readingPdfTarget &&
                    (book.sourceType === 'upload' ||
                      book.pdfUrl.startsWith('data:application/pdf')) && (
                      <a
                        href={readingPdfTarget.url}
                        download={book.fileName || `${book.title}.pdf`}
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-bold hover:bg-slate-100"
                      >
                        <Download className="w-4 h-4" />
                        PDF yuklab olish
                      </a>
                    )}
                  <button
                    type="button"
                    disabled={
                      busyBookReserveId === book.id || (!myReservation && availableCopies <= 0)
                    }
                    onClick={() => handleToggleBookReservation(book)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-[#0A1E3D] text-xs font-bold hover:bg-slate-100 disabled:opacity-50"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    {myReservation ? 'Band qilingan · Bekor qilish' : 'Band qilish (Bron)'}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setReadingBook(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-white"
                >
                  Yopish
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ========================================================= */}
      {/* ONLINE TEST RUNNER MODAL                                  */}
      {/* ========================================================= */}
      {activeTakingTest && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-[#0A1E3D] text-white">
              <div>
                <p className="text-[11px] font-bold text-[#F2BA1D]">
                  {activeTakingTest.subject} · {activeTakingTest.questionsCount} ta savol · +{activeTakingTest.coinReward} IDUM Coin
                </p>
                <h3 className="text-base sm:text-lg font-bold">{activeTakingTest.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveTakingTest(null)}
                className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {activeTakingTest.questions.map((q, qIdx) => (
                <div
                  key={qIdx}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                >
                  <p className="text-sm font-bold text-[#0A1E3D]">
                    <span className="font-mono-num mr-1.5">{qIdx + 1}.</span>
                    {q.question}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oIdx) => {
                      const chosen = testAnswers[qIdx] === oIdx;
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() =>
                            setTestAnswers((prev) => {
                              const next = prev.slice();
                              next[qIdx] = oIdx;
                              return next;
                            })
                          }
                          className={`text-left px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                            chosen
                              ? 'bg-[#0A1E3D] text-[#F2BA1D] border-[#0A1E3D]'
                              : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          <span className="font-mono-num mr-1.5">
                            {String.fromCharCode(65 + oIdx)})
                          </span>
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-mono-num font-semibold text-slate-600">
                Javob berildi: {testAnswers.filter((a) => a >= 0).length} / {activeTakingTest.questions.length}
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTakingTest(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-white"
                >
                  Bekor qilish
                </button>
                <button
                  type="button"
                  disabled={submittingTest}
                  onClick={async () => {
                    if (!activeTakingTest) return;
                    setSubmittingTest(true);
                    try {
                      const res = await submitOnlineTestByStudent({
                        student: profile,
                        test: activeTakingTest,
                        selectedAnswers: testAnswers,
                      });
                      setLastTestResult(res);
                      setActiveTakingTest(null);
                      setFeedbackMsg(
                        `Test yakunlandi! ${res.correctCount}/${res.totalQuestions} (${res.percentage}%) — ${res.score} ball va +${res.coinsEarned} IDUM Coin qo‘shildi.`
                      );
                      setTimeout(() => setFeedbackMsg(null), 6000);
                    } catch (err) {
                      setFeedbackMsg(formatFirestoreErrorUz(err));
                    } finally {
                      setSubmittingTest(false);
                    }
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#0A1E3D] hover:bg-[#132d59] text-[#F2BA1D] text-xs font-extrabold disabled:opacity-50"
                >
                  {submittingTest ? 'Tekshirilmoqda...' : 'Testni yakunlash va tekshirish'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* INTERACTIVE HOMEWORK SUBMISSION / QUIZ MODAL              */}
      {/* ========================================================= */}
      {submittingHomework && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-[#0A1E3D] text-white">
              <div>
                <p className="text-[11px] font-bold text-[#F2BA1D]">
                  {submittingHomework.subject} · Muddat: {submittingHomework.dueDate} · +{submittingHomework.coinReward || 10} IDUM Coin
                </p>
                <h3 className="text-base sm:text-lg font-bold">{submittingHomework.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSubmittingHomework(null)}
                className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-700 whitespace-pre-line">
                {submittingHomework.description}
              </div>

              {submittingHomework.questions && submittingHomework.questions.length >= 3 ? (
                <div className="space-y-4">
                  {submittingHomework.questions.map((q, qIdx) => (
                    <div
                      key={qIdx}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                    >
                      <p className="text-sm font-bold text-[#0A1E3D]">
                        <span className="font-mono-num mr-1.5">{qIdx + 1}.</span>
                        {q.question}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, oIdx) => {
                          const chosen = hwQuizAnswers[qIdx] === oIdx;
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              onClick={() =>
                                setHwQuizAnswers((prev) => {
                                  const next = prev.slice();
                                  next[qIdx] = oIdx;
                                  return next;
                                })
                              }
                              className={`text-left px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                                chosen
                                  ? 'bg-[#0A1E3D] text-[#F2BA1D] border-[#0A1E3D]'
                                  : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
                              }`}
                            >
                              <span className="font-mono-num mr-1.5">
                                {String.fromCharCode(65 + oIdx)})
                              </span>
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Bajarilgan vazifa haqida qisqa izoh / javob (ixtiyoriy)
                  </label>
                  <textarea
                    rows={4}
                    maxLength={800}
                    value={hwSubmitNote}
                    onChange={(e) => setHwSubmitNote(e.target.value)}
                    placeholder="Masalan: Daftarga barcha misollarni yechdim, rasm/faylni ustozga ko‘rsatdim..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                  />
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
              {submittingHomework.questions && submittingHomework.questions.length >= 3 ? (
                <span className="text-xs font-mono-num font-semibold text-slate-600">
                  Tanlandi: {hwQuizAnswers.filter((a) => a >= 0).length} / {submittingHomework.questions.length}
                </span>
              ) : (
                <span className="text-xs text-slate-500">
                  Yuborilgach o‘qituvchi tasdiqlashi bilan +{submittingHomework.coinReward || 10} IDUM Coin olasiz
                </span>
              )}
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setSubmittingHomework(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-white"
                >
                  Bekor qilish
                </button>
                <button
                  type="button"
                  disabled={
                    submittingHwBusy ||
                    (Boolean(submittingHomework.questions?.length) &&
                      hwQuizAnswers.some((a) => a < 0))
                  }
                  onClick={async () => {
                    if (!submittingHomework) return;
                    setSubmittingHwBusy(true);
                    try {
                      const res = await submitHomeworkByStudent({
                        student: profile,
                        homework: submittingHomework,
                        note: hwSubmitNote,
                        selectedAnswers: submittingHomework.questions?.length ? hwQuizAnswers : undefined,
                      });
                      const title = submittingHomework.title;
                      setSubmittingHomework(null);
                      if (res.status === 'approved') {
                        setFeedbackMsg(
                          `«${title}» muvaffaqiyatli yechildi (${res.quizCorrectCount}/${res.quizTotalQuestions}) — Bajarildi va +${res.coinsAwarded} IDUM Coin qo‘shildi!`
                        );
                      } else if (res.status === 'revision_requested') {
                        setFeedbackMsg(
                          `«${title}» bo‘yicha natija ${res.quizCorrectCount}/${res.quizTotalQuestions} (kamida 60% kerak). Qayta ishlab yuboring.`
                        );
                      } else {
                        setFeedbackMsg(
                          `«${title}» vazifasi «Topshirildi» holatida ustozga yuborildi.`
                        );
                      }
                      setTimeout(() => setFeedbackMsg(null), 6000);
                    } catch (err) {
                      setFeedbackMsg(formatFirestoreErrorUz(err));
                    } finally {
                      setSubmittingHwBusy(false);
                    }
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#0A1E3D] hover:bg-[#132d59] text-[#F2BA1D] text-xs font-extrabold disabled:opacity-50"
                >
                  {submittingHwBusy
                    ? 'Yuborilmoqda...'
                    : submittingHomework.questions?.length
                      ? 'Testni tekshirish va yuborish'
                      : 'Topshirish'}
                </button>
              </div>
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
