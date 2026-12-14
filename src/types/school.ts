import { Timestamp } from 'firebase/firestore';

export type UserRole = 'student' | 'teacher' | 'admin' | 'inspector' | 'parent';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type ContactVisibility = 'public' | 'staff_only' | 'private';
export type BehaviorSeverity = 'positive' | 'warning' | 'red_flag';
export type RecordStatus = 'active' | 'appealed' | 'revised' | 'resolved';
export type AppealStatus = 'pending' | 'approved' | 'rejected';
export type NotificationType =
  | 'red_flag_alert'
  | 'zero_streak_alert'
  | 'appeal_created'
  | 'appeal_resolved'
  | 'student_pending'
  | 'parent_pending'
  | 'excuse_submitted'
  | 'excuse_resolved'
  | 'inspector_case_forwarded'
  | 'class_announcement'
  | 'homework_assigned';

export type InspectorCaseStatus =
  | 'pending_review'
  | 'forwarded_to_inspector'
  | 'in_progress'
  | 'closed'
  | 'dismissed';

export interface UserAccount {
  uid: string;
  firstName: string;
  lastName: string;
  login: string;
  email: string;
  role: UserRole;
  status: ApprovalStatus;
  classId?: string;
  className?: string;
  subject?: string;
  telegram?: string;
  phone?: string;
  bio?: string;
  photoUrl?: string;
  phoneVisibility?: ContactVisibility;
  telegramVisibility?: ContactVisibility;
  interestsAndClubs?: string;
  preparingSubjects?: string;
  targetUniversity?: string;
  careerInterests?: string;
  rejectionReason?: string;
  childStudentId?: string;
  childStudentName?: string;
  childClassId?: string;
  childClassName?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface UserProfileDirectory {
  uid: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  classId?: string;
  className?: string;
  subject?: string;
  photoUrl?: string;
  bio?: string;
  publicPhone?: string;
  publicTelegram?: string;
  phoneVisibility?: ContactVisibility;
  telegramVisibility?: ContactVisibility;
  interestsAndClubs?: string;
  preparingSubjects?: string;
  targetUniversity?: string;
  careerInterests?: string;
  isActive: boolean;
  updatedAt?: Timestamp;
}

export interface StaffContact {
  uid: string;
  phone?: string;
  telegram?: string;
  phoneVisibility?: ContactVisibility;
  telegramVisibility?: ContactVisibility;
  updatedAt?: Timestamp;
}

export interface PublicClass {
  id: string;
  name: string;
  gradeLevel: number;
  isActive: boolean;
}

export interface SchoolClass {
  id: string;
  name: string;
  gradeLevel: number;
  academicYear: string;
  room?: string;
  homeroomTeacherId?: string;
  homeroomTeacherName?: string;
  teacherIds: string[];
  isActive: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface TeacherPublic {
  uid: string;
  firstName: string;
  lastName: string;
  subject: string;
  telegram?: string;
  photoUrl?: string;
  classIds: string[];
  homeroomClassId?: string;
  isActive: boolean;
  updatedAt?: Timestamp;
}

export interface StudentRoster {
  uid: string;
  firstName: string;
  lastName: string;
  classId: string;
  className: string;
  status: ApprovalStatus;
  teacherIds: string[];
  homeroomTeacherId?: string;
  activeRedFlags: number;
  consecutiveZeros: number;
  orderNumber?: number;
  accountStatus?: 'unregistered' | 'pending' | 'linked';
  notes?: string;
  updatedAt?: Timestamp;
}

export interface ScheduleEntry {
  id: string;
  classId: string;
  className: string;
  dayOfWeek: number; // 1 = Dushanba ... 6 = Shanba
  lessonOrder: number; // 1..8
  startTime: string;
  endTime: string;
  subject: string;
  teacherId?: string;
  teacherName: string;
  room: string;
  homework?: string;
  isPublished: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface GradeRecord {
  id: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  subject: string;
  teacherId: string;
  teacherName: string;
  homeroomTeacherId?: string;
  score: number; // 0..5
  date: string; // YYYY-MM-DD
  lessonOrder: number;
  comment?: string;
  source?: 'manual' | 'online_test';
  testId?: string;
  status: 'active' | 'appealed' | 'revised';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface BehaviorLog {
  id: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  teacherId: string;
  teacherName: string;
  homeroomTeacherId?: string;
  severity: BehaviorSeverity;
  reason: string;
  date: string;
  status: 'active' | 'appealed' | 'resolved';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AppealRecord {
  id: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  targetType: 'grade' | 'behavior';
  targetId: string;
  targetSummary: string;
  teacherId: string;
  teacherName: string;
  reason: string;
  status: AppealStatus;
  resolutionNote?: string;
  resolvedBy?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface NotificationItem {
  id: string;
  recipientRole:
    | 'admin'
    | 'psychologist'
    | 'homeroom_teacher'
    | 'teacher'
    | 'student'
    | 'inspector'
    | 'parent';
  recipientId: string;
  type: NotificationType;
  title: string;
  message: string;
  studentId?: string;
  studentName?: string;
  classId?: string;
  className?: string;
  isRead: boolean;
  createdBy: string;
  createdAt?: Timestamp;
}

export interface InspectorCase {
  id: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  redFlagCount: number;
  triggerReason: string;
  status: InspectorCaseStatus;
  officialNote?: string;
  verifiedByUid?: string;
  verifiedByName?: string;
  inspectorUid?: string;
  inspectorName?: string;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface InspectorAction {
  id: string;
  caseId: string;
  studentId: string;
  studentName: string;
  className: string;
  inspectorUid: string;
  inspectorName: string;
  actionType: string;
  notes: string;
  createdAt?: Timestamp;
}

export interface SchoolSettings {
  id: string;
  schoolName: string;
  academicYear: string;
  redFlagThreshold: number;
  zeroStreakThreshold: number;
  seededClasses?: string[];
  updatedBy?: string;
  updatedAt?: Timestamp;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entityType:
    | 'grade'
    | 'behavior'
    | 'appeal'
    | 'class'
    | 'schedule'
    | 'user'
    | 'inspector_case'
    | 'settings'
    | 'event'
    | 'attendance'
    | 'news'
    | 'profile'
    | 'excuse'
    | 'club'
    | 'trust_box'
    | 'reward'
    | 'homework'
    | 'online_test'
    | 'announcement'
    | 'certificate'
    | 'library'
    | 'consultation'
    | 'class_story'
    | 'lesson_plan'
    | 'daily_question'
    | 'milliy_sertifikat'
    | 'mentoring';
  entityId: string;
  studentId?: string;
  classId?: string;
  details: string;
  createdAt?: Timestamp;
}

export type AttendanceStatus = 'present' | 'absent' | 'excused';

export interface StudentRanking {
  studentId: string;
  firstName: string;
  lastName: string;
  classId: string;
  className: string;
  averageScore: number;
  totalScoreSum: number;
  gradesCount: number;
  subjectStats?: Record<string, { sum: number; count: number; avg: number }>;
  isActive: boolean;
  updatedAt?: Timestamp;
}

export interface SchoolEvent {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  date: string;
  time: string;
  location: string;
  totalCapacity: number;
  perClassLimit: number;
  registeredCount: number;
  classCounts: Record<string, number>;
  isPublished: boolean;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface EventRegistration {
  id: string;
  eventId: string;
  eventTitle: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  createdAt?: Timestamp;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  date: string;
  lessonOrder?: number;
  subject?: string;
  status: AttendanceStatus;
  note?: string;
  recordedBy: string;
  recordedByName: string;
  homeroomTeacherId?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SchoolNews {
  id: string;
  title: string;
  summary?: string;
  content: string;
  imageUrl?: string;
  category: string;
  publishedDate: string;
  authorId: string;
  authorName: string;
  isPublished: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export const DAYS_OF_WEEK: { value: number; label: string; short: string }[] = [
  { value: 1, label: 'Dushanba', short: 'Du' },
  { value: 2, label: 'Seshanba', short: 'Se' },
  { value: 3, label: 'Chorshanba', short: 'Ch' },
  { value: 4, label: 'Payshanba', short: 'Pa' },
  { value: 5, label: 'Juma', short: 'Ju' },
  { value: 6, label: 'Shanba', short: 'Sh' },
];

export const DEFAULT_LESSON_TIMES: Record<number, { start: string; end: string }> = {
  1: { start: '08:30', end: '09:15' },
  2: { start: '09:25', end: '10:10' },
  3: { start: '10:20', end: '11:05' },
  4: { start: '11:20', end: '12:05' },
  5: { start: '12:15', end: '13:00' },
  6: { start: '13:10', end: '13:55' },
  7: { start: '14:05', end: '14:50' },
  8: { start: '15:00', end: '15:45' },
};

export const FIELD_LIMITS = {
  nameMax: 80,
  loginMax: 160,
  classNameMax: 40,
  subjectMax: 100,
  telegramMax: 80,
  roomMax: 40,
  homeworkMax: 500,
  commentMax: 400,
  reasonMax: 500,
  appealReasonMax: 600,
  eventTitleMax: 180,
  eventDescMax: 2500,
  newsTitleMax: 200,
  newsSummaryMax: 400,
  newsContentMax: 5000,
  attendanceNoteMax: 300,
  imageUrlMax: 300000,
  pdfUrlMax: 920000,
  photoUrlMax: 1000,
  phoneMax: 30,
  bioMax: 600,
  interestsMax: 500,
  preparingSubjectsMax: 400,
  targetUniversityMax: 200,
  careerInterestsMax: 300,
  idPattern: /^[a-zA-Z0-9_-]+$/,
};

export interface GradeBackupSnapshot {
  version: string;
  exportedAt: string;
  exportedBy: {
    uid: string;
    name: string;
    email: string;
  };
  summary: {
    gradesCount: number;
    zeroStreakAlertsCount: number;
    studentsWithZeroStreakCount: number;
  };
  grades: Array<
    Omit<GradeRecord, 'createdAt' | 'updatedAt'> & {
      createdAt?: string | null;
      updatedAt?: string | null;
    }
  >;
  zeroStreakNotifications: Array<
    Omit<NotificationItem, 'createdAt'> & {
      createdAt?: string | null;
    }
  >;
  studentsZeroStreakSnapshot: Array<{
    uid: string;
    firstName: string;
    lastName: string;
    classId: string;
    className: string;
    consecutiveZeros: number;
  }>;
}

export interface ResetGradesResult {
  backupFileName: string;
  backupJson: string;
  deletedGradesCount: number;
  deletedZeroStreakAlertsCount: number;
  resetStudentStreakCount: number;
}

export type PasswordResetMethod = 'admin' | 'sms';
export type PasswordResetStatus = 'pending' | 'resolved' | 'rejected';

export interface PasswordResetRequest {
  id: string;
  role: UserRole;
  identifier: string;
  contactPhone?: string;
  method: PasswordResetMethod;
  status: PasswordResetStatus;
  resolutionNote?: string;
  resolvedBy?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type ExcuseRequestStatus = 'pending' | 'approved' | 'rejected';

export interface ParentExcuseRequest {
  id: string;
  parentId: string;
  parentName: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  homeroomTeacherId?: string;
  dateFrom: string;
  dateTo: string;
  reasonCategory: string;
  reasonText: string;
  attachmentNote?: string;
  status: ExcuseRequestStatus;
  teacherNote?: string;
  reviewedBy?: string;
  reviewedByName?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface LibraryQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
}

export type LibraryReservationStatus = 'reserved' | 'returned' | 'cancelled';

export interface LibraryBook {
  id: string;
  title: string;
  author: string;
  category: 'textbook' | 'fiction' | 'olympiad';
  gradeLabel: string;
  subject: string;
  description: string;
  pdfUrl: string;
  pagesCount: number;
  chaptersSummary?: string[];
  quizQuestions?: LibraryQuizQuestion[];
  totalCopies?: number;
  reservedCount?: number;
  fileName?: string;
  fileSizeKb?: number;
  sourceType?: 'upload' | 'url';
  isPublished?: boolean;
  createdBy?: string;
  createdByName?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface LibraryReadRecord {
  id: string;
  bookId: string;
  bookTitle: string;
  studentId: string;
  studentName: string;
  quizScore?: number;
  createdAt?: Timestamp;
}

export interface LibraryReservation {
  id: string;
  bookId: string;
  bookTitle: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  status: LibraryReservationStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ClubItem {
  id: string;
  name: string;
  category: string;
  teacherName: string;
  scheduleText: string;
  room: string;
  description: string;
  maxCapacity: number;
}

export interface ClubEnrollment {
  id: string;
  clubId: string;
  clubName: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  createdAt?: Timestamp;
}

export type TrustBoxRecipient = 'psychologist' | 'director' | 'inspector';
export type TrustBoxStatus = 'new' | 'in_review' | 'resolved';

export interface TrustBoxMessage {
  id: string;
  senderUid: string;
  isAnonymous: boolean;
  senderDisplayName: string;
  className?: string;
  recipientRole: TrustBoxRecipient;
  category: string;
  subject: string;
  message: string;
  status: TrustBoxStatus;
  replyText?: string;
  repliedByName?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface RewardItem {
  id: string;
  title: string;
  description: string;
  costCoins: number;
  stock?: number;
  category: 'book' | 'gift' | 'pass' | 'certificate';
  iconName?: string;
  imageUrl?: string;
  isActive?: boolean;
  lastRedemptionId?: string;
  createdBy?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type RewardRedemptionStatus = 'pending' | 'fulfilled' | 'cancelled';

export interface RewardRedemption {
  id: string;
  rewardId: string;
  rewardTitle: string;
  costCoins: number;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  status: RewardRedemptionStatus;
  adminNote?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface HomeworkQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
}

export type HomeworkCompletionStatus = 'submitted' | 'approved' | 'revision_requested';

export interface HomeworkItem {
  id: string;
  classId: string;
  className: string;
  subject: string;
  teacherId: string;
  teacherName: string;
  lessonOrder?: number;
  title: string;
  description: string;
  dueDate: string;
  materialTitle?: string;
  materialUrl?: string;
  questions?: HomeworkQuizQuestion[];
  coinReward?: number;
  isPublished: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface HomeworkCompletion {
  id: string;
  homeworkId: string;
  classId: string;
  studentId: string;
  studentName: string;
  teacherId: string;
  completed: boolean;
  status?: HomeworkCompletionStatus;
  note?: string;
  selectedAnswers?: number[];
  quizCorrectCount?: number;
  quizTotalQuestions?: number;
  coinsAwarded?: number;
  teacherFeedback?: string;
  reviewedBy?: string;
  reviewedByName?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OnlineTestQuestion {
  question: string;
  options: string[];
  correctIndex: number;
}

export interface OnlineTest {
  id: string;
  classId: string;
  className: string;
  subject: string;
  teacherId: string;
  teacherName: string;
  homeroomTeacherId?: string;
  title: string;
  description?: string;
  durationMinutes: number;
  coinReward: number;
  questionsCount: number;
  questions: OnlineTestQuestion[];
  dueDate?: string;
  isPublished: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OnlineTestSubmission {
  id: string;
  testId: string;
  testTitle: string;
  classId: string;
  className: string;
  subject: string;
  teacherId: string;
  studentId: string;
  studentName: string;
  selectedAnswers: number[];
  correctCount: number;
  totalQuestions: number;
  percentage: number;
  score: number;
  coinsEarned: number;
  createdAt?: Timestamp;
}

export interface ClassAnnouncement {
  id: string;
  classId: string;
  className: string;
  teacherId: string;
  teacherName: string;
  category: string;
  title: string;
  message: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AnnouncementRead {
  id: string;
  announcementId: string;
  classId: string;
  teacherId: string;
  parentId: string;
  parentName: string;
  studentId: string;
  studentName: string;
  createdAt?: Timestamp;
}

export type OlympiadLevel =
  | 'Maktab'
  | 'Tuman'
  | 'Shahar / Viloyat'
  | 'Respublika'
  | 'Xalqaro';

export interface StudentCertificate {
  id: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  title: string;
  subject: string;
  olympiadLevel: OlympiadLevel;
  place: string;
  issuedDate: string;
  issuer: string;
  certificateNumber?: string;
  verifiedByStaff: boolean;
  verifiedByName?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ConsultationSlot {
  id: string;
  teacherId: string;
  teacherName: string;
  subject: string;
  dayOfWeek: number;
  dayLabel: string;
  date: string;
  startTime: string;
  endTime: string;
  room: string;
  topic: string;
  maxCapacity: number;
  bookedCount: number;
  isPublished: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type ConsultationBookingStatus = 'booked' | 'cancelled';

export interface ConsultationBooking {
  id: string;
  slotId: string;
  subject: string;
  teacherId: string;
  teacherName: string;
  dayLabel: string;
  date: string;
  startTime: string;
  endTime: string;
  room: string;
  topic: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  status: ConsultationBookingStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type ClassStoryReactionType = 'heart' | 'clap';

export interface ClassStory {
  id: string;
  classId: string;
  className: string;
  authorId: string;
  authorName: string;
  authorRole: 'teacher' | 'admin';
  category: string;
  title: string;
  content: string;
  imageUrl?: string;
  heartCount: number;
  clapCount: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ClassStoryReaction {
  id: string;
  storyId: string;
  classId: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  heart: boolean;
  clap: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ClassChatMessage {
  id: string;
  classId: string;
  className: string;
  senderId: string;
  senderName: string;
  senderRole: 'student' | 'teacher' | 'admin';
  text: string;
  replyToId?: string;
  replyToSenderName?: string;
  replyToPreview?: string;
  createdAt?: Timestamp;
}

export interface HomeroomChatMessage {
  id: string;
  classId: string;
  className: string;
  studentId: string;
  studentName: string;
  teacherId: string;
  teacherName: string;
  senderId: string;
  senderName: string;
  senderRole: 'student' | 'teacher';
  text: string;
  replyToId?: string;
  replyToSenderName?: string;
  replyToPreview?: string;
  createdAt?: Timestamp;
}

export interface ChatReadState {
  id: string;
  userId: string;
  channelKey: string;
  lastReadAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface LessonPlanStage {
  stageOrder: number;
  title: string;
  durationMinutes: number;
  teacherActivity: string;
  studentActivity: string;
  methodNote: string;
}

export interface LessonPlan {
  id: string;
  teacherId: string;
  teacherName: string;
  classId: string;
  className: string;
  subject: string;
  date: string;
  topic: string;
  lessonType: string;
  methods: string[];
  objectives: string;
  equipment: string;
  stages: LessonPlanStage[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DailyQuestionItem {
  id: string;
  subject: string;
  difficulty: 'Oson' | 'O‘rta' | 'Mantiqiy';
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface DailyQuestionAnswer {
  id: string;
  date: string;
  questionId: string;
  subject: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  selectedIndex: number;
  isCorrect: boolean;
  coinsEarned: number;
  createdAt?: Timestamp;
}

export interface NewYearGameReward {
  id: string;
  sessionId: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  score: number;
  caughtCount: number;
  giftsCount: number;
  durationSeconds: number;
  coinsEarned: number;
  startedAtMs: number;
  completedAtMs: number;
  createdAt?: Timestamp;
}

export type MilliySertifikatSubject =
  | 'Matematika'
  | 'Fizika'
  | 'Ona tili'
  | 'Ingliz tili'
  | 'Informatika'
  | 'Kimyo'
  | 'Biologiya';

export interface MilliySertifikatAttempt {
  id: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  subject: MilliySertifikatSubject;
  correctCount: number;
  totalQuestions: number;
  percentage: number;
  estimatedScore: number;
  gradeLevel: string;
  durationSeconds: number;
  createdAt?: Timestamp;
}

export type MentorRequestStatus = 'open' | 'answered' | 'resolved';

export interface MentorRequest {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterClassId: string;
  requesterClassName: string;
  subject: string;
  title: string;
  description: string;
  status: MentorRequestStatus;
  answersCount: number;
  acceptedAnswerId?: string;
  acceptedMentorId?: string;
  acceptedMentorName?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MentorAnswer {
  id: string;
  requestId: string;
  requesterId: string;
  mentorId: string;
  mentorName: string;
  mentorClassName: string;
  content: string;
  isAccepted: boolean;
  coinsAwarded: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PublicStats {
  id: string;
  studentsCount: number;
  teachersCount: number;
  classesCount: number;
  updatedAt?: Timestamp;
}

export type MentorModeId =
  | 'free'
  | 'subjects'
  | 'homework'
  | 'mentor'
  | 'quiz'
  | 'career';

export interface MentorAiMessage {
  id: string;
  uid: string;
  role: 'user' | 'assistant';
  text: string;
  subject?: string;
  sessionId?: string;
  sessionTitle?: string;
  mode?: MentorModeId;
  createdAt?: Timestamp;
}

export interface TelegramPostLink {
  text: string;
  url: string;
}

export interface TelegramPostItem {
  id: string;
  url: string;
  datetime: string;
  text: string;
  links: TelegramPostLink[];
  images: string[];
  video: string | null;
  views?: string;
  isAchievement: boolean;
  manualAchievement?: boolean;
  isPublished?: boolean;
  fetchedAt: string;
}

