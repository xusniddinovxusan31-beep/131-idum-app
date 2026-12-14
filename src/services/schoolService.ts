import {
  User,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  getSecondaryAuth,
  googleProvider,
  handleFirestoreError,
  storage,
} from '../firebase/config';
import {
  MAX_PROFILE_PHOTO_BYTES,
  deleteOwnedStoragePhotoQuietly,
  uploadProfilePhotoToStorage,
  validateProfilePhotoFile,
} from './imageService';
export { MAX_PROFILE_PHOTO_BYTES, uploadProfilePhotoToStorage, validateProfilePhotoFile };
import {
  CLASS_10B_DEFAULT_ID,
  CLASS_10B_DEFAULT_NAME,
  CLASS_10B_INITIAL_ROSTER,
} from '../data/class10BRoster';
import {
  CLASS_10B_SCHEDULE_SEED_KEY,
  CLASS_10B_WED_SAT_SCHEDULE,
} from '../data/class10BSchedule';
import {
  STANDARD_CLASSES_SEED_KEY,
  STANDARD_PUBLIC_CLASSES,
  mergeWithStandardPublicClasses,
} from '../data/standardClasses';
import { BOOK_MINI_QUIZZES, BOOK_READER_SUMMARIES, LIBRARY_BOOKS, REWARD_ITEMS } from '../data/schoolCatalogs';
import {
  AppealRecord,
  AttendanceRecord,
  AttendanceStatus,
  AuditLog,
  BehaviorLog,
  BehaviorSeverity,
  ClassAnnouncement,
  ClassChatMessage,
  ClassStory,
  ClassStoryReaction,
  ClassStoryReactionType,
  ClubEnrollment,
  ClubItem,
  ConsultationBooking,
  ConsultationSlot,
  ContactVisibility,
  DAYS_OF_WEEK,
  EventRegistration,
  ExcuseRequestStatus,
  FIELD_LIMITS,
  GradeBackupSnapshot,
  GradeRecord,
  HomeworkCompletion,
  HomeworkCompletionStatus,
  HomeworkItem,
  HomeworkQuizQuestion,
  HomeroomChatMessage,
  InspectorCase,
  LibraryBook,
  LibraryQuizQuestion,
  LibraryReadRecord,
  LibraryReservation,
  LibraryReservationStatus,
  NotificationItem,
  OlympiadLevel,
  OnlineTest,
  OnlineTestQuestion,
  OnlineTestSubmission,
  ParentExcuseRequest,
  PasswordResetMethod,
  PasswordResetRequest,
  PasswordResetStatus,
  PublicClass,
  PublicStats,
  ResetGradesResult,
  RewardItem,
  RewardRedemption,
  RewardRedemptionStatus,
  TelegramPostItem,
  ScheduleEntry,
  SchoolClass,
  SchoolEvent,
  SchoolNews,
  SchoolSettings,
  StaffContact,
  StudentCertificate,
  StudentRanking,
  StudentRoster,
  TeacherPublic,
  TrustBoxMessage,
  TrustBoxRecipient,
  TrustBoxStatus,
  DailyQuestionAnswer,
  LessonPlan,
  LessonPlanStage,
  MentorAiMessage,
  MentorAnswer,
  MentorModeId,
  MentorRequest,
  MilliySertifikatSubject,
  NewYearGameReward,
  UserAccount,
  UserProfileDirectory,
  UserRole,
} from '../types/school';

export function normalizeLoginToEmail(loginOrEmail: string): string {
  const cleaned = loginOrEmail.trim().toLowerCase();
  if (cleaned.includes('@')) {
    return cleaned;
  }
  const safeHandle = cleaned.replace(/[^a-z0-9._-]/g, '_');
  return `${safeHandle}@131idum.uz`;
}

function clampStr(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function newId(collectionName: string): string {
  return doc(collection(db, collectionName)).id;
}

export async function writeAuditLog(params: {
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entityType: AuditLog['entityType'];
  entityId: string;
  studentId?: string;
  classId?: string;
  details: string;
}): Promise<void> {
  const id = newId('audit_logs');
  const payload: Record<string, unknown> = {
    id,
    actorId: params.actorId,
    actorName: clampStr(params.actorName, 160),
    actorRole: params.actorRole,
    action: clampStr(params.action, 100),
    entityType: params.entityType,
    entityId: params.entityId,
    details: clampStr(params.details, 600),
    createdAt: serverTimestamp(),
  };
  if (params.studentId) payload.studentId = params.studentId;
  if (params.classId) payload.classId = params.classId;

  try {
    await setDoc(doc(db, 'audit_logs', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `audit_logs/${id}`);
  }
}

export async function fetchPublicClasses(): Promise<PublicClass[]> {
  try {
    const q = query(collection(db, 'public_classes'), where('isActive', '==', true));
    const snap = await getDocs(q);
    const fetched = snap.docs.map((d) => d.data() as PublicClass);
    return mergeWithStandardPublicClasses(fetched);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'public_classes');
  }
}

export async function resolveSignedInProfile(firebaseUser: User): Promise<UserAccount | null> {
  const userRef = doc(db, 'users', firebaseUser.uid);
  let userSnap;
  try {
    userSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
  }

  const emailLower = (firebaseUser.email || '').toLowerCase();
  const isBootstrappedAdmin =
    Boolean(firebaseUser.emailVerified) && emailLower === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  if (userSnap.exists()) {
    const existingProfile = userSnap.data() as UserAccount;
    if (isBootstrappedAdmin) {
      try {
        const adminRef = doc(db, 'admins', firebaseUser.uid);
        const adminSnap = await getDoc(adminRef);
        if (!adminSnap.exists()) {
          await setDoc(adminRef, {
            uid: firebaseUser.uid,
            email: emailLower,
            createdAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `admins/${firebaseUser.uid}`);
      }
    }
    return existingProfile;
  }

  // First-time sign-in for bootstrapped administrator
  if (isBootstrappedAdmin) {
    const displayParts = (firebaseUser.displayName || 'Maktab Administratori').trim().split(/\s+/);
    const firstName = clampStr(displayParts[0] || 'Administrator', FIELD_LIMITS.nameMax);
    const lastName = clampStr(displayParts.slice(1).join(' ') || '131-IDUM', FIELD_LIMITS.nameMax);
    const adminProfile = {
      uid: firebaseUser.uid,
      firstName,
      lastName,
      login: emailLower,
      email: emailLower,
      role: 'admin' as const,
      status: 'approved' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'admins', firebaseUser.uid), {
        uid: firebaseUser.uid,
        email: emailLower,
        createdAt: serverTimestamp(),
      });
      batch.set(userRef, adminProfile);
      await batch.commit();
      const createdSnap = await getDoc(userRef);
      return createdSnap.data() as UserAccount;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${firebaseUser.uid}`);
    }
  }

  // Check if user has a pre-authorized verified staff invite (teacher or inspector)
  if (firebaseUser.emailVerified && emailLower) {
    try {
      const inviteRef = doc(db, 'teacher_invites', emailLower);
      const inviteSnap = await getDoc(inviteRef);
      if (inviteSnap.exists()) {
        const invite = inviteSnap.data() as {
          email: string;
          firstName: string;
          lastName: string;
          role?: 'teacher' | 'inspector';
          subject: string;
          telegram?: string;
          classIds?: string[];
          claimedByUid?: string;
        };
        if (!invite.claimedByUid) {
          const staffRole = invite.role === 'inspector' ? 'inspector' : 'teacher';
          const batch = writeBatch(db);
          batch.set(userRef, {
            uid: firebaseUser.uid,
            firstName: clampStr(invite.firstName, FIELD_LIMITS.nameMax),
            lastName: clampStr(invite.lastName, FIELD_LIMITS.nameMax),
            login: emailLower,
            email: emailLower,
            role: staffRole,
            status: 'approved',
            subject: clampStr(invite.subject, FIELD_LIMITS.subjectMax),
            telegram: clampStr(invite.telegram || '', FIELD_LIMITS.telegramMax),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          if (staffRole === 'teacher') {
            batch.set(doc(db, 'teachers_public', firebaseUser.uid), {
              uid: firebaseUser.uid,
              firstName: clampStr(invite.firstName, FIELD_LIMITS.nameMax),
              lastName: clampStr(invite.lastName, FIELD_LIMITS.nameMax),
              subject: clampStr(invite.subject, FIELD_LIMITS.subjectMax),
              telegram: clampStr(invite.telegram || '', FIELD_LIMITS.telegramMax),
              classIds: Array.isArray(invite.classIds) ? invite.classIds.slice(0, 30) : [],
              isActive: true,
              updatedAt: serverTimestamp(),
            });
          }
          batch.update(inviteRef, { claimedByUid: firebaseUser.uid });
          await batch.commit();
          const createdSnap = await getDoc(userRef);
          return createdSnap.data() as UserAccount;
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `teacher_invites/${emailLower}`);
    }
  }

  return null;
}

export async function signInWithCredentials(loginOrEmail: string, password: string): Promise<User> {
  const email = normalizeLoginToEmail(loginOrEmail);
  const credential = await signInWithEmailAndPassword(auth, email, password);
  return credential.user;
}

export async function signInWithGooglePopup(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export async function sendVerificationEmailToCurrentUser(): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Tizimga kirilgan foydalanuvchi topilmadi.');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function refreshCurrentUserVerification(): Promise<{
  emailVerified: boolean;
  profile: UserAccount | null;
}> {
  if (!auth.currentUser) {
    return { emailVerified: false, profile: null };
  }
  await auth.currentUser.reload();
  await auth.currentUser.getIdToken(true);
  const profile = await resolveSignedInProfile(auth.currentUser);
  return {
    emailVerified: Boolean(auth.currentUser.emailVerified),
    profile,
  };
}

export async function checkAdminRegistryAccess(firebaseUser: User): Promise<boolean> {
  const emailLower = (firebaseUser.email || '').toLowerCase();
  if (firebaseUser.emailVerified && emailLower === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export async function registerStudentWithPassword(params: {
  firstName: string;
  lastName: string;
  classId: string;
  className: string;
  login: string;
  password: string;
}): Promise<UserAccount> {
  const email = normalizeLoginToEmail(params.login);
  const credential = await createUserWithEmailAndPassword(auth, email, params.password);
  return createPendingStudentDocs(credential.user, {
    firstName: params.firstName,
    lastName: params.lastName,
    classId: params.classId,
    className: params.className,
    login: params.login.trim().toLowerCase(),
    email,
  });
}

export async function createPendingStudentDocs(
  firebaseUser: User,
  params: {
    firstName: string;
    lastName: string;
    classId: string;
    className: string;
    login: string;
    email: string;
  }
): Promise<UserAccount> {
  const firstName = clampStr(params.firstName, FIELD_LIMITS.nameMax);
  const lastName = clampStr(params.lastName, FIELD_LIMITS.nameMax);
  const login = clampStr(params.login, FIELD_LIMITS.loginMax);
  const email = clampStr(params.email.toLowerCase(), FIELD_LIMITS.loginMax);
  const className = clampStr(params.className, FIELD_LIMITS.classNameMax);

  const notifId = newId('notifications');
  const auditId = newId('audit_logs');

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', firebaseUser.uid), {
      uid: firebaseUser.uid,
      firstName,
      lastName,
      login,
      email,
      role: 'student',
      status: 'pending',
      classId: params.classId,
      className,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'students_roster', firebaseUser.uid), {
      uid: firebaseUser.uid,
      firstName,
      lastName,
      classId: params.classId,
      className,
      status: 'pending',
      accountStatus: 'pending',
      teacherIds: [],
      homeroomTeacherId: '',
      activeRedFlags: 0,
      consecutiveZeros: 0,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'notifications', notifId), {
      id: notifId,
      recipientRole: 'admin',
      recipientId: 'admin',
      type: 'student_pending',
      title: "Yangi o'quvchi tasdiq kutmoqda",
      message: `${firstName} ${lastName} (${className}) tizimdan ro'yxatdan o'tdi. Tasdiqlash kutilmoqda.`,
      studentId: firebaseUser.uid,
      studentName: `${firstName} ${lastName}`,
      classId: params.classId,
      className,
      isRead: false,
      createdBy: firebaseUser.uid,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'audit_logs', auditId), {
      id: auditId,
      actorId: firebaseUser.uid,
      actorName: `${firstName} ${lastName}`,
      actorRole: 'student',
      action: "O'quvchi ro'yxatdan o'tdi",
      entityType: 'user',
      entityId: firebaseUser.uid,
      studentId: firebaseUser.uid,
      classId: params.classId,
      details: `${firstName} ${lastName} (${className}) ro'yxatdan o'tdi — tasdiq kutilmoqda.`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
    return snap.data() as UserAccount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${firebaseUser.uid}`);
  }
}

// ==========================================
// ADMIN OPERATIONS (STUDENTS, TEACHERS, INSPECTORS, CLASSES, SETTINGS)
// ==========================================

export async function approveOrRejectStudent(params: {
  admin: UserAccount;
  student: UserAccount;
  decision: 'approved' | 'rejected';
  classObj?: SchoolClass | null;
  rejectionReason?: string;
  linkToRosterEntry?: StudentRoster | null;
}): Promise<void> {
  const targetClassId =
    params.linkToRosterEntry?.classId || params.classObj?.id || params.student.classId || '';
  const targetClassName =
    params.linkToRosterEntry?.className || params.classObj?.name || params.student.className || '';
  const teacherIds = (
    params.classObj?.teacherIds ||
    params.linkToRosterEntry?.teacherIds ||
    []
  ).slice(0, 30);
  const homeroomTeacherId =
    params.classObj?.homeroomTeacherId || params.linkToRosterEntry?.homeroomTeacherId || '';
  const linkSource = params.decision === 'approved' ? params.linkToRosterEntry : null;

  try {
    const batch = writeBatch(db);
    const userUpdate: Record<string, unknown> = {
      status: params.decision,
      classId: targetClassId,
      className: targetClassName,
      updatedAt: serverTimestamp(),
    };
    if (params.decision === 'rejected' && params.rejectionReason) {
      userUpdate.rejectionReason = clampStr(params.rejectionReason, 300);
    } else if (params.decision === 'approved') {
      userUpdate.rejectionReason = '';
    }

    batch.update(doc(db, 'users', params.student.uid), userUpdate);

    const rosterPayload: Record<string, unknown> = {
      uid: params.student.uid,
      firstName: linkSource?.firstName || params.student.firstName,
      lastName: linkSource?.lastName || params.student.lastName,
      classId: targetClassId,
      className: targetClassName,
      status: params.decision,
      accountStatus: params.decision === 'approved' ? 'linked' : 'pending',
      teacherIds,
      homeroomTeacherId,
      activeRedFlags: linkSource ? linkSource.activeRedFlags : 0,
      consecutiveZeros: linkSource ? linkSource.consecutiveZeros : 0,
      updatedAt: serverTimestamp(),
    };
    if (linkSource?.orderNumber !== undefined) {
      rosterPayload.orderNumber = linkSource.orderNumber;
    }
    if (linkSource?.notes) {
      rosterPayload.notes = clampStr(linkSource.notes, 200);
    }

    batch.set(doc(db, 'students_roster', params.student.uid), rosterPayload, { merge: true });

    if (params.decision === 'approved') {
      batch.set(
        doc(db, 'student_rankings', params.student.uid),
        {
          studentId: params.student.uid,
          firstName: clampStr(linkSource?.firstName || params.student.firstName, FIELD_LIMITS.nameMax),
          lastName: clampStr(linkSource?.lastName || params.student.lastName, FIELD_LIMITS.nameMax),
          classId: targetClassId,
          className: clampStr(targetClassName, FIELD_LIMITS.classNameMax),
          averageScore: 0,
          totalScoreSum: 0,
          gradesCount: 0,
          isActive: true,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }

    if (linkSource && linkSource.uid !== params.student.uid) {
      batch.delete(doc(db, 'students_roster', linkSource.uid));
      batch.delete(doc(db, 'student_rankings', linkSource.uid));
    }

    await batch.commit();

    // Migrate any grades or behavior logs previously recorded on the placeholder roster entry
    if (linkSource && linkSource.uid !== params.student.uid) {
      const [oldGradesSnap, oldBehaviorsSnap] = await Promise.all([
        getDocs(query(collection(db, 'grades'), where('studentId', '==', linkSource.uid))),
        getDocs(query(collection(db, 'behavior_logs'), where('studentId', '==', linkSource.uid))),
      ]);

      if (!oldGradesSnap.empty || !oldBehaviorsSnap.empty) {
        const migrateBatch = writeBatch(db);
        const linkedFullName = `${linkSource.firstName} ${linkSource.lastName}`;
        oldGradesSnap.docs.forEach((gDoc) => {
          const g = gDoc.data() as GradeRecord;
          const newGradeId = newId('grades');
          migrateBatch.set(doc(db, 'grades', newGradeId), {
            id: newGradeId,
            studentId: params.student.uid,
            studentName: clampStr(linkedFullName, 160),
            classId: g.classId,
            className: g.className,
            subject: g.subject,
            teacherId: g.teacherId,
            teacherName: g.teacherName,
            homeroomTeacherId: g.homeroomTeacherId || '',
            score: g.score,
            date: g.date,
            lessonOrder: g.lessonOrder,
            comment: g.comment || '',
            status: 'active',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          migrateBatch.delete(doc(db, 'grades', g.id));
        });
        oldBehaviorsSnap.docs.forEach((bDoc) => {
          const b = bDoc.data() as BehaviorLog;
          const newLogId = newId('behavior_logs');
          migrateBatch.set(doc(db, 'behavior_logs', newLogId), {
            id: newLogId,
            studentId: params.student.uid,
            studentName: clampStr(linkedFullName, 160),
            classId: b.classId,
            className: b.className,
            teacherId: b.teacherId,
            teacherName: b.teacherName,
            homeroomTeacherId: b.homeroomTeacherId || '',
            severity: b.severity,
            reason: b.reason,
            date: b.date,
            status: 'active',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          migrateBatch.delete(doc(db, 'behavior_logs', b.id));
        });
        await migrateBatch.commit();
      }
    }

    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: `${params.admin.firstName} ${params.admin.lastName}`,
      actorRole: 'admin',
      action:
        params.decision === 'approved'
          ? linkSource
            ? "O'quvchi tasdiqlandi va sinf ro'yxatiga bog'landi"
            : "O'quvchi tasdiqlandi"
          : "O'quvchi rad etildi",
      entityType: 'user',
      entityId: params.student.uid,
      studentId: params.student.uid,
      classId: targetClassId,
      details: `${params.student.firstName} ${params.student.lastName} (${targetClassName}) — ${
        params.decision === 'approved'
          ? linkSource
            ? `Tasdiqlandi (#${linkSource.orderNumber || '-'} yozuvga bog'landi)`
            : 'Tasdiqlandi'
          : `Rad etildi: ${params.rejectionReason || ''}`
      }`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${params.student.uid}`);
  }
}

export async function createTeacherWithPasswordByAdmin(params: {
  admin: UserAccount;
  firstName: string;
  lastName: string;
  subject: string;
  telegram: string;
  login: string;
  password: string;
}): Promise<string> {
  const email = normalizeLoginToEmail(params.login);
  const secondaryAuth = getSecondaryAuth();
  const credential = await createUserWithEmailAndPassword(secondaryAuth, email, params.password);
  const teacherUid = credential.user.uid;
  await signOut(secondaryAuth);

  const firstName = clampStr(params.firstName, FIELD_LIMITS.nameMax);
  const lastName = clampStr(params.lastName, FIELD_LIMITS.nameMax);
  const subject = clampStr(params.subject, FIELD_LIMITS.subjectMax);
  const telegram = clampStr(params.telegram, FIELD_LIMITS.telegramMax);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', teacherUid), {
      uid: teacherUid,
      firstName,
      lastName,
      login: clampStr(params.login.trim().toLowerCase(), FIELD_LIMITS.loginMax),
      email,
      role: 'teacher',
      status: 'approved',
      subject,
      telegram,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'teachers_public', teacherUid), {
      uid: teacherUid,
      firstName,
      lastName,
      subject,
      telegram,
      classIds: [],
      homeroomClassId: '',
      isActive: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: `${params.admin.firstName} ${params.admin.lastName}`,
      actorRole: 'admin',
      action: "O'qituvchi qo'shildi",
      entityType: 'user',
      entityId: teacherUid,
      details: `${firstName} ${lastName} (${subject}, Telegram: ${telegram || "yo'q"}) qo'shildi.`,
    });
    return teacherUid;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${teacherUid}`);
  }
}

export async function createTeacherGoogleInviteByAdmin(params: {
  admin: UserAccount;
  firstName: string;
  lastName: string;
  subject: string;
  telegram: string;
  googleEmail: string;
  role?: 'teacher' | 'inspector';
}): Promise<void> {
  const email = params.googleEmail.trim().toLowerCase();
  const firstName = clampStr(params.firstName, FIELD_LIMITS.nameMax);
  const lastName = clampStr(params.lastName, FIELD_LIMITS.nameMax);
  const subject = clampStr(params.subject, FIELD_LIMITS.subjectMax);
  const telegram = clampStr(params.telegram, FIELD_LIMITS.telegramMax);
  const role = params.role || 'teacher';

  try {
    await setDoc(doc(db, 'teacher_invites', email), {
      email,
      firstName,
      lastName,
      role,
      subject,
      telegram,
      classIds: [],
      createdAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: `${params.admin.firstName} ${params.admin.lastName}`,
      actorRole: 'admin',
      action: role === 'inspector' ? 'Inspektor taklifi yaratildi' : "O'qituvchi taklifi yaratildi",
      entityType: 'user',
      entityId: email,
      details: `${firstName} ${lastName} (${email}, ${role}) uchun Google taklif yaratildi.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `teacher_invites/${email}`);
  }
}

export async function createInspectorWithPasswordByAdmin(params: {
  admin: UserAccount;
  firstName: string;
  lastName: string;
  telegram: string;
  login: string;
  password: string;
}): Promise<string> {
  const email = normalizeLoginToEmail(params.login);
  const secondaryAuth = getSecondaryAuth();
  const credential = await createUserWithEmailAndPassword(secondaryAuth, email, params.password);
  const inspectorUid = credential.user.uid;
  await signOut(secondaryAuth);

  const firstName = clampStr(params.firstName, FIELD_LIMITS.nameMax);
  const lastName = clampStr(params.lastName, FIELD_LIMITS.nameMax);
  const telegram = clampStr(params.telegram, FIELD_LIMITS.telegramMax);

  try {
    await setDoc(doc(db, 'users', inspectorUid), {
      uid: inspectorUid,
      firstName,
      lastName,
      login: clampStr(params.login.trim().toLowerCase(), FIELD_LIMITS.loginMax),
      email,
      role: 'inspector',
      status: 'approved',
      subject: 'Profilaktika inspektori',
      telegram,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: `${params.admin.firstName} ${params.admin.lastName}`,
      actorRole: 'admin',
      action: "Profilaktika inspektori qo'shildi",
      entityType: 'user',
      entityId: inspectorUid,
      details: `${firstName} ${lastName} (Profilaktika inspektori) hisobi yaratildi.`,
    });
    return inspectorUid;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${inspectorUid}`);
  }
}

export async function updateInspectorByAdmin(params: {
  admin: UserAccount;
  inspectorUid: string;
  firstName: string;
  lastName: string;
  telegram: string;
  isActive: boolean;
}): Promise<void> {
  const firstName = clampStr(params.firstName, FIELD_LIMITS.nameMax);
  const lastName = clampStr(params.lastName, FIELD_LIMITS.nameMax);
  const telegram = clampStr(params.telegram, FIELD_LIMITS.telegramMax);

  try {
    await updateDoc(doc(db, 'users', params.inspectorUid), {
      firstName,
      lastName,
      telegram,
      status: params.isActive ? 'approved' : 'rejected',
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: `${params.admin.firstName} ${params.admin.lastName}`,
      actorRole: 'admin',
      action: 'Inspektor tahrirlandi',
      entityType: 'user',
      entityId: params.inspectorUid,
      details: `${firstName} ${lastName} ma'lumotlari yangilandi.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${params.inspectorUid}`);
  }
}

export async function deleteInspectorByAdmin(admin: UserAccount, inspector: UserAccount): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', inspector.uid));
    await writeAuditLog({
      actorId: admin.uid,
      actorName: `${admin.firstName} ${admin.lastName}`,
      actorRole: 'admin',
      action: "Inspektor o'chirildi",
      entityType: 'user',
      entityId: inspector.uid,
      details: `${inspector.firstName} ${inspector.lastName} tizimdan o'chirildi.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${inspector.uid}`);
  }
}

export async function updateTeacherByAdmin(params: {
  admin: UserAccount;
  teacherUid: string;
  firstName: string;
  lastName: string;
  subject: string;
  telegram: string;
  isActive: boolean;
}): Promise<void> {
  const firstName = clampStr(params.firstName, FIELD_LIMITS.nameMax);
  const lastName = clampStr(params.lastName, FIELD_LIMITS.nameMax);
  const subject = clampStr(params.subject, FIELD_LIMITS.subjectMax);
  const telegram = clampStr(params.telegram, FIELD_LIMITS.telegramMax);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', params.teacherUid), {
      firstName,
      lastName,
      subject,
      telegram,
      status: params.isActive ? 'approved' : 'rejected',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'teachers_public', params.teacherUid), {
      firstName,
      lastName,
      subject,
      telegram,
      isActive: params.isActive,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: `${params.admin.firstName} ${params.admin.lastName}`,
      actorRole: 'admin',
      action: "O'qituvchi tahrirlandi",
      entityType: 'user',
      entityId: params.teacherUid,
      details: `${firstName} ${lastName} (${subject}) ma'lumotlari yangilandi.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `teachers_public/${params.teacherUid}`);
  }
}

export async function deleteTeacherByAdmin(admin: UserAccount, teacher: TeacherPublic): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'teachers_public', teacher.uid));
    batch.delete(doc(db, 'users', teacher.uid));
    await batch.commit();

    await writeAuditLog({
      actorId: admin.uid,
      actorName: `${admin.firstName} ${admin.lastName}`,
      actorRole: 'admin',
      action: "O'qituvchi o'chirildi",
      entityType: 'user',
      entityId: teacher.uid,
      details: `${teacher.firstName} ${teacher.lastName} tizimdan o'chirildi.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `teachers_public/${teacher.uid}`);
  }
}

export async function saveClassByAdmin(params: {
  admin: UserAccount;
  existingClass?: SchoolClass | null;
  name: string;
  gradeLevel: number;
  academicYear: string;
  room: string;
  homeroomTeacherId: string;
  homeroomTeacherName: string;
  teacherIds: string[];
  allTeachers: TeacherPublic[];
  classStudents: StudentRoster[];
  existingUserUids?: Set<string>;
}): Promise<string> {
  const classId = params.existingClass?.id || newId('classes');
  const name = clampStr(params.name, FIELD_LIMITS.classNameMax);
  const academicYear = clampStr(params.academicYear, 20);
  const room = clampStr(params.room, FIELD_LIMITS.roomMax);
  const uniqueTeachers = Array.from(
    new Set([
      ...params.teacherIds.filter(Boolean),
      ...(params.homeroomTeacherId ? [params.homeroomTeacherId] : []),
    ])
  ).slice(0, 30);

  try {
    const batch = writeBatch(db);
    if (params.existingClass) {
      batch.update(doc(db, 'classes', classId), {
        name,
        gradeLevel: params.gradeLevel,
        academicYear,
        room,
        homeroomTeacherId: params.homeroomTeacherId,
        homeroomTeacherName: clampStr(params.homeroomTeacherName, 160),
        teacherIds: uniqueTeachers,
        isActive: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(doc(db, 'classes', classId), {
        id: classId,
        name,
        gradeLevel: params.gradeLevel,
        academicYear,
        room,
        homeroomTeacherId: params.homeroomTeacherId,
        homeroomTeacherName: clampStr(params.homeroomTeacherName, 160),
        teacherIds: uniqueTeachers,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'public_classes', classId), {
      id: classId,
      name,
      gradeLevel: params.gradeLevel,
      isActive: true,
    });

    for (const student of params.classStudents) {
      batch.update(doc(db, 'students_roster', student.uid), {
        className: name,
        teacherIds: uniqueTeachers,
        homeroomTeacherId: params.homeroomTeacherId,
        updatedAt: serverTimestamp(),
      });
      const hasAccount = params.existingUserUids
        ? params.existingUserUids.has(student.uid)
        : student.accountStatus === 'linked' || student.accountStatus === 'pending';
      if (hasAccount) {
        batch.update(doc(db, 'users', student.uid), {
          className: name,
          updatedAt: serverTimestamp(),
        });
      }
    }

    for (const t of params.allTeachers) {
      const shouldHave = uniqueTeachers.includes(t.uid);
      const currentSet = new Set(t.classIds || []);
      const had = currentSet.has(classId);
      const homeroomUpdate =
        params.homeroomTeacherId === t.uid
          ? classId
          : t.homeroomClassId === classId
            ? ''
            : t.homeroomClassId || '';

      if (shouldHave !== had || homeroomUpdate !== (t.homeroomClassId || '')) {
        if (shouldHave) currentSet.add(classId);
        else currentSet.delete(classId);
        batch.update(doc(db, 'teachers_public', t.uid), {
          classIds: Array.from(currentSet).slice(0, 30),
          homeroomClassId: homeroomUpdate,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();

    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: `${params.admin.firstName} ${params.admin.lastName}`,
      actorRole: 'admin',
      action: params.existingClass ? 'Sinf tahrirlandi' : 'Yangi sinf yaratildi',
      entityType: 'class',
      entityId: classId,
      classId,
      details: `${name} sinfi (${uniqueTeachers.length} ta o'qituvchi, xona: ${room || '-'}) saqlandi.`,
    });
    return classId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `classes/${classId}`);
  }
}

export async function deleteClassByAdmin(params: {
  admin: UserAccount;
  schoolClass: SchoolClass;
  classSchedules: ScheduleEntry[];
  allTeachers: TeacherPublic[];
}): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'classes', params.schoolClass.id));
    batch.delete(doc(db, 'public_classes', params.schoolClass.id));
    for (const s of params.classSchedules) {
      batch.delete(doc(db, 'schedules', s.id));
    }
    for (const t of params.allTeachers) {
      if ((t.classIds || []).includes(params.schoolClass.id) || t.homeroomClassId === params.schoolClass.id) {
        batch.update(doc(db, 'teachers_public', t.uid), {
          classIds: (t.classIds || []).filter((cid) => cid !== params.schoolClass.id),
          homeroomClassId: t.homeroomClassId === params.schoolClass.id ? '' : t.homeroomClassId || '',
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();

    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: `${params.admin.firstName} ${params.admin.lastName}`,
      actorRole: 'admin',
      action: "Sinf o'chirildi",
      entityType: 'class',
      entityId: params.schoolClass.id,
      classId: params.schoolClass.id,
      details: `${params.schoolClass.name} sinfi va uning dars jadvali o'chirildi.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `classes/${params.schoolClass.id}`);
  }
}

export async function assignStudentToClassByAdmin(params: {
  admin: UserAccount;
  student: StudentRoster;
  targetClass: SchoolClass;
}): Promise<void> {
  try {
    const userSnap = await getDoc(doc(db, 'users', params.student.uid));
    const batch = writeBatch(db);
    if (userSnap.exists()) {
      batch.update(doc(db, 'users', params.student.uid), {
        classId: params.targetClass.id,
        className: params.targetClass.name,
        updatedAt: serverTimestamp(),
      });
    }
    batch.update(doc(db, 'students_roster', params.student.uid), {
      classId: params.targetClass.id,
      className: params.targetClass.name,
      teacherIds: params.targetClass.teacherIds.slice(0, 30),
      homeroomTeacherId: params.targetClass.homeroomTeacherId || '',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: `${params.admin.firstName} ${params.admin.lastName}`,
      actorRole: 'admin',
      action: "O'quvchi sinfga biriktirildi",
      entityType: 'user',
      entityId: params.student.uid,
      studentId: params.student.uid,
      classId: params.targetClass.id,
      details: `${params.student.firstName} ${params.student.lastName} -> ${params.targetClass.name} sinfiga o'tkazildi.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `students_roster/${params.student.uid}`);
  }
}

export async function ensureClass10BSeeded(
  admin: UserAccount
): Promise<{ seeded: boolean; count: number; classId: string }> {
  try {
    const settingsRef = doc(db, 'school_settings', 'main');
    const settingsSnap = await getDoc(settingsRef);
    const settingsData = settingsSnap.exists() ? (settingsSnap.data() as SchoolSettings) : null;
    const seededList = settingsData?.seededClasses || [];
    if (seededList.includes(CLASS_10B_DEFAULT_NAME)) {
      return { seeded: false, count: 0, classId: '' };
    }

    const classesSnap = await getDocs(collection(db, 'classes'));
    const existing10B = classesSnap.docs
      .map((d) => d.data() as SchoolClass)
      .find((c) => c.name.trim().toLowerCase() === CLASS_10B_DEFAULT_NAME.toLowerCase());

    const targetClassId = existing10B?.id || CLASS_10B_DEFAULT_ID;
    const targetClassName = existing10B?.name || CLASS_10B_DEFAULT_NAME;
    const targetTeacherIds = existing10B?.teacherIds?.slice(0, 30) || [];
    const targetHomeroomId = existing10B?.homeroomTeacherId || '';

    const rosterSnap = await getDocs(
      query(collection(db, 'students_roster'), where('classId', '==', targetClassId))
    );
    const existingUids = new Set(rosterSnap.docs.map((d) => d.id));

    const batch = writeBatch(db);
    if (!existing10B) {
      batch.set(doc(db, 'classes', targetClassId), {
        id: targetClassId,
        name: targetClassName,
        gradeLevel: 10,
        academicYear: settingsData?.academicYear || '2026-2027',
        room: '',
        homeroomTeacherId: '',
        homeroomTeacherName: '',
        teacherIds: [],
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'public_classes', targetClassId), {
        id: targetClassId,
        name: targetClassName,
        gradeLevel: 10,
        isActive: true,
      });
    }

    let createdCount = 0;
    for (const item of CLASS_10B_INITIAL_ROSTER) {
      if (existingUids.has(item.uid)) continue;
      const payload: Record<string, unknown> = {
        uid: item.uid,
        firstName: item.firstName,
        lastName: item.lastName,
        classId: targetClassId,
        className: targetClassName,
        status: 'approved',
        accountStatus: 'unregistered',
        orderNumber: item.orderNumber,
        teacherIds: targetTeacherIds,
        homeroomTeacherId: targetHomeroomId,
        activeRedFlags: 0,
        consecutiveZeros: 0,
        updatedAt: serverTimestamp(),
      };
      if (item.notes) {
        payload.notes = item.notes;
      }
      batch.set(doc(db, 'students_roster', item.uid), payload);
      createdCount += 1;
    }

    const nextSeeded = Array.from(new Set([...seededList, CLASS_10B_DEFAULT_NAME])).slice(0, 50);
    batch.set(
      settingsRef,
      {
        id: 'main',
        schoolName:
          settingsData?.schoolName ||
          '131-IDUM (Ixtisoslashtirilgan davlat umumta’lim maktabi)',
        academicYear: settingsData?.academicYear || '2026-2027',
        redFlagThreshold: settingsData?.redFlagThreshold ?? 3,
        zeroStreakThreshold: settingsData?.zeroStreakThreshold ?? 3,
        seededClasses: nextSeeded,
        updatedBy: admin.uid,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    await batch.commit();

    if (createdCount > 0) {
      await writeAuditLog({
        actorId: admin.uid,
        actorName: `${admin.firstName} ${admin.lastName}`,
        actorRole: 'admin',
        action: "10-B sinfi ro'yxati yuklandi",
        entityType: 'class',
        entityId: targetClassId,
        classId: targetClassId,
        details: `10-B sinfiga ${createdCount} ta boshlang'ich o'quvchi yozuvi biriktirildi (akkauntsiz ro'yxat).`,
      });
    }

    return { seeded: createdCount > 0 || !existing10B, count: createdCount, classId: targetClassId };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'students_roster');
  }
}

export async function ensureClass10BWedSatScheduleSeeded(
  admin: UserAccount
): Promise<{ seeded: boolean; count: number; classId: string }> {
  try {
    const settingsRef = doc(db, 'school_settings', 'main');
    const settingsSnap = await getDoc(settingsRef);
    const settingsData = settingsSnap.exists() ? (settingsSnap.data() as SchoolSettings) : null;
    const seededList = settingsData?.seededClasses || [];
    if (seededList.includes(CLASS_10B_SCHEDULE_SEED_KEY)) {
      return { seeded: false, count: 0, classId: '' };
    }

    const classesSnap = await getDocs(collection(db, 'classes'));
    const existing10B = classesSnap.docs
      .map((d) => d.data() as SchoolClass)
      .find((c) => c.name.trim().toLowerCase() === CLASS_10B_DEFAULT_NAME.toLowerCase());

    if (!existing10B) {
      return { seeded: false, count: 0, classId: '' };
    }

    const [existingSchedulesSnap, teachersSnap] = await Promise.all([
      getDocs(query(collection(db, 'schedules'), where('classId', '==', existing10B.id))),
      getDocs(collection(db, 'teachers_public')),
    ]);

    const occupiedSlots = new Set<string>();
    const existingIds = new Set<string>();
    existingSchedulesSnap.docs.forEach((d) => {
      const s = d.data() as ScheduleEntry;
      occupiedSlots.add(`${s.dayOfWeek}-${s.lessonOrder}`);
      existingIds.add(d.id);
    });

    const activeTeachers = teachersSnap.docs
      .map((d) => d.data() as TeacherPublic)
      .filter((t) => t.isActive);

    const findMatchingTeacher = (subjectName: string): TeacherPublic | undefined => {
      const norm = subjectName.trim().toLowerCase();
      const assignedMatch = activeTeachers.find(
        (t) =>
          (t.classIds || []).includes(existing10B.id) &&
          t.subject.trim().toLowerCase() === norm
      );
      if (assignedMatch) return assignedMatch;
      return activeTeachers.find((t) => t.subject.trim().toLowerCase() === norm);
    };

    const fallbackRoom = existing10B.room?.trim()
      ? clampStr(existing10B.room, FIELD_LIMITS.roomMax)
      : 'Belgilanmagan';

    const batch = writeBatch(db);
    let createdCount = 0;

    for (const item of CLASS_10B_WED_SAT_SCHEDULE) {
      // Strictly never touch Monday (1) or Tuesday (2), and never overwrite existing slots
      if (item.dayOfWeek < 3 || item.dayOfWeek > 6) continue;
      if (occupiedSlots.has(`${item.dayOfWeek}-${item.lessonOrder}`) || existingIds.has(item.id)) {
        continue;
      }

      const matchedTeacher = findMatchingTeacher(item.subject);
      const teacherName = matchedTeacher
        ? clampStr(`${matchedTeacher.firstName} ${matchedTeacher.lastName}`, 160)
        : 'Belgilanmagan';

      batch.set(doc(db, 'schedules', item.id), {
        id: item.id,
        classId: existing10B.id,
        className: clampStr(existing10B.name, FIELD_LIMITS.classNameMax),
        dayOfWeek: item.dayOfWeek,
        lessonOrder: item.lessonOrder,
        startTime: item.startTime,
        endTime: item.endTime,
        subject: clampStr(item.subject, FIELD_LIMITS.subjectMax),
        teacherId: matchedTeacher?.uid || '',
        teacherName,
        room: fallbackRoom,
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      createdCount += 1;
    }

    const nextSeeded = Array.from(new Set([...seededList, CLASS_10B_SCHEDULE_SEED_KEY])).slice(0, 50);
    batch.set(
      settingsRef,
      {
        id: 'main',
        schoolName:
          settingsData?.schoolName ||
          '131-IDUM (Ixtisoslashtirilgan davlat umumta’lim maktabi)',
        academicYear: settingsData?.academicYear || '2026-2027',
        redFlagThreshold: settingsData?.redFlagThreshold ?? 3,
        zeroStreakThreshold: settingsData?.zeroStreakThreshold ?? 3,
        seededClasses: nextSeeded,
        updatedBy: admin.uid,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    await batch.commit();

    if (createdCount > 0) {
      await writeAuditLog({
        actorId: admin.uid,
        actorName: `${admin.firstName} ${admin.lastName}`,
        actorRole: 'admin',
        action: '10-B sinfi jadvali (Chor–Shan) qo‘shildi',
        entityType: 'schedule',
        entityId: existing10B.id,
        classId: existing10B.id,
        details: `10-B sinfi uchun Chorshanba–Shanba kunlariga ${createdCount} ta dars jadvali qo‘shildi (Dushanba va Seshanba o‘zgarishsiz qoldirildi).`,
      });
    }

    return { seeded: createdCount > 0, count: createdCount, classId: existing10B.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'schedules');
  }
}

export async function addRosterStudentByAdmin(params: {
  admin: UserAccount;
  schoolClass: SchoolClass;
  firstName: string;
  lastName: string;
  orderNumber?: number;
  notes?: string;
}): Promise<string> {
  const uid = `roster_${newId('students_roster')}`;
  const firstName = clampStr(params.firstName, FIELD_LIMITS.nameMax);
  const lastName = clampStr(params.lastName, FIELD_LIMITS.nameMax);
  const payload: Record<string, unknown> = {
    uid,
    firstName,
    lastName,
    classId: params.schoolClass.id,
    className: params.schoolClass.name,
    status: 'approved',
    accountStatus: 'unregistered',
    teacherIds: params.schoolClass.teacherIds.slice(0, 30),
    homeroomTeacherId: params.schoolClass.homeroomTeacherId || '',
    activeRedFlags: 0,
    consecutiveZeros: 0,
    updatedAt: serverTimestamp(),
  };
  if (typeof params.orderNumber === 'number' && params.orderNumber >= 1 && params.orderNumber <= 500) {
    payload.orderNumber = params.orderNumber;
  }
  if (params.notes?.trim()) {
    payload.notes = clampStr(params.notes, 200);
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'students_roster', uid), payload);
    batch.set(doc(db, 'student_rankings', uid), {
      studentId: uid,
      firstName,
      lastName,
      classId: params.schoolClass.id,
      className: clampStr(params.schoolClass.name, FIELD_LIMITS.classNameMax),
      averageScore: 0,
      totalScoreSum: 0,
      gradesCount: 0,
      isActive: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: `${params.admin.firstName} ${params.admin.lastName}`,
      actorRole: 'admin',
      action: "Sinf ro'yxatiga o'quvchi qo'shildi",
      entityType: 'user',
      entityId: uid,
      studentId: uid,
      classId: params.schoolClass.id,
      details: `${lastName} ${firstName} (${params.schoolClass.name}) sinf ro'yxatiga qo'shildi.`,
    });
    return uid;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `students_roster/${uid}`);
  }
}

export async function updateRosterStudentByAdmin(params: {
  admin: UserAccount;
  student: StudentRoster;
  firstName: string;
  lastName: string;
  targetClass: SchoolClass;
  orderNumber?: number;
  notes?: string;
}): Promise<void> {
  const firstName = clampStr(params.firstName, FIELD_LIMITS.nameMax);
  const lastName = clampStr(params.lastName, FIELD_LIMITS.nameMax);
  const updateData: Record<string, unknown> = {
    firstName,
    lastName,
    classId: params.targetClass.id,
    className: params.targetClass.name,
    teacherIds: params.targetClass.teacherIds.slice(0, 30),
    homeroomTeacherId: params.targetClass.homeroomTeacherId || '',
    notes: clampStr(params.notes || '', 200),
    updatedAt: serverTimestamp(),
  };
  if (typeof params.orderNumber === 'number' && params.orderNumber >= 1 && params.orderNumber <= 500) {
    updateData.orderNumber = params.orderNumber;
  }

  try {
    const [userSnap, rankingSnap] = await Promise.all([
      getDoc(doc(db, 'users', params.student.uid)),
      getDoc(doc(db, 'student_rankings', params.student.uid)),
    ]);
    const batch = writeBatch(db);
    batch.update(doc(db, 'students_roster', params.student.uid), updateData);
    if (userSnap.exists()) {
      batch.update(doc(db, 'users', params.student.uid), {
        firstName,
        lastName,
        classId: params.targetClass.id,
        className: params.targetClass.name,
        updatedAt: serverTimestamp(),
      });
    }
    if (rankingSnap.exists()) {
      batch.update(doc(db, 'student_rankings', params.student.uid), {
        firstName,
        lastName,
        classId: params.targetClass.id,
        className: clampStr(params.targetClass.name, FIELD_LIMITS.classNameMax),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();

    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: `${params.admin.firstName} ${params.admin.lastName}`,
      actorRole: 'admin',
      action: "O'quvchi ma'lumotlari tahrirlandi",
      entityType: 'user',
      entityId: params.student.uid,
      studentId: params.student.uid,
      classId: params.targetClass.id,
      details: `${lastName} ${firstName} (${params.targetClass.name}) yozuvi yangilandi.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `students_roster/${params.student.uid}`);
  }
}

export async function deleteRosterStudentByAdmin(
  admin: UserAccount,
  student: StudentRoster
): Promise<void> {
  try {
    const [userSnap, rankingSnap] = await Promise.all([
      getDoc(doc(db, 'users', student.uid)),
      getDoc(doc(db, 'student_rankings', student.uid)),
    ]);
    const batch = writeBatch(db);
    batch.delete(doc(db, 'students_roster', student.uid));
    if (userSnap.exists()) {
      batch.delete(doc(db, 'users', student.uid));
    }
    if (rankingSnap.exists()) {
      batch.delete(doc(db, 'student_rankings', student.uid));
    }
    await batch.commit();

    await writeAuditLog({
      actorId: admin.uid,
      actorName: `${admin.firstName} ${admin.lastName}`,
      actorRole: 'admin',
      action: "O'quvchi ro'yxatdan o'chirildi",
      entityType: 'user',
      entityId: student.uid,
      studentId: student.uid,
      classId: student.classId,
      details: `${student.lastName} ${student.firstName} (${student.className}) sinf ro'yxatidan o'chirildi.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `students_roster/${student.uid}`);
  }
}

export async function saveScheduleEntryByAdmin(params: {
  admin: UserAccount;
  existingId?: string;
  classId: string;
  className: string;
  dayOfWeek: number;
  lessonOrder: number;
  startTime: string;
  endTime: string;
  subject: string;
  teacherId: string;
  teacherName: string;
  room: string;
  homework?: string;
}): Promise<string> {
  const id = params.existingId || newId('schedules');
  const subject = clampStr(params.subject, FIELD_LIMITS.subjectMax);
  const teacherName = clampStr(params.teacherName, 160);
  const room = clampStr(params.room, FIELD_LIMITS.roomMax);
  const homework = clampStr(params.homework || '', FIELD_LIMITS.homeworkMax);

  try {
    if (params.existingId) {
      await updateDoc(doc(db, 'schedules', id), {
        classId: params.classId,
        className: clampStr(params.className, FIELD_LIMITS.classNameMax),
        dayOfWeek: params.dayOfWeek,
        lessonOrder: params.lessonOrder,
        startTime: params.startTime,
        endTime: params.endTime,
        subject,
        teacherId: params.teacherId,
        teacherName,
        room,
        homework,
        isPublished: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'schedules', id), {
        id,
        classId: params.classId,
        className: clampStr(params.className, FIELD_LIMITS.classNameMax),
        dayOfWeek: params.dayOfWeek,
        lessonOrder: params.lessonOrder,
        startTime: params.startTime,
        endTime: params.endTime,
        subject,
        teacherId: params.teacherId,
        teacherName,
        room,
        homework,
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: `${params.admin.firstName} ${params.admin.lastName}`,
      actorRole: 'admin',
      action: params.existingId ? 'Dars jadvali tahrirlandi' : 'Dars jadvaliga dars qo‘shildi',
      entityType: 'schedule',
      entityId: id,
      classId: params.classId,
      details: `${params.className}: ${params.lessonOrder}-dars ${subject} (${teacherName}, ${room}-xona).`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `schedules/${id}`);
  }
}

export async function deleteScheduleEntryByAdmin(admin: UserAccount, entry: ScheduleEntry): Promise<void> {
  try {
    await deleteDoc(doc(db, 'schedules', entry.id));
    await writeAuditLog({
      actorId: admin.uid,
      actorName: `${admin.firstName} ${admin.lastName}`,
      actorRole: 'admin',
      action: "Dars jadvalidan dars o'chirildi",
      entityType: 'schedule',
      entityId: entry.id,
      classId: entry.classId,
      details: `${entry.className}: ${entry.lessonOrder}-dars (${entry.subject}) o'chirildi.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `schedules/${entry.id}`);
  }
}

export async function saveSchoolSettingsByAdmin(params: {
  admin: UserAccount;
  schoolName: string;
  academicYear: string;
  redFlagThreshold: number;
  zeroStreakThreshold: number;
}): Promise<void> {
  try {
    await setDoc(
      doc(db, 'school_settings', 'main'),
      {
        id: 'main',
        schoolName: clampStr(params.schoolName, 160),
        academicYear: clampStr(params.academicYear, 20),
        redFlagThreshold: params.redFlagThreshold,
        zeroStreakThreshold: params.zeroStreakThreshold,
        updatedBy: params.admin.uid,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: `${params.admin.firstName} ${params.admin.lastName}`,
      actorRole: 'admin',
      action: 'Maktab sozlamalari yangilandi',
      entityType: 'settings',
      entityId: 'main',
      details: `${params.schoolName} (${params.academicYear}) · Qizil belgi chegarasi: ${params.redFlagThreshold}, Ketma-ket 0 ball: ${params.zeroStreakThreshold}.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'school_settings/main');
  }
}

// ==========================================
// TEACHER OPERATIONS (GRADING & BEHAVIOR)
// ==========================================

export async function recordGradeByTeacher(params: {
  teacher: UserAccount;
  student: StudentRoster;
  schoolClass: SchoolClass;
  subject: string;
  score: number;
  date: string;
  lessonOrder: number;
  comment: string;
}): Promise<{ zeroStreakTriggered: boolean }> {
  const gradeId = newId('grades');
  const teacherName = `${params.teacher.firstName} ${params.teacher.lastName}`;
  const studentName = `${params.student.firstName} ${params.student.lastName}`;
  const homeroomId = params.schoolClass.homeroomTeacherId || '';
  const nextConsecutiveZeros = params.score === 0 ? (params.student.consecutiveZeros || 0) + 1 : 0;
  const zeroStreakTriggered = params.score === 0 && nextConsecutiveZeros >= 3;

  let existingSnap;
  try {
    existingSnap = await getDocs(
      query(collection(db, 'grades'), where('teacherId', '==', params.teacher.uid))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'grades');
  }

  const duplicate = existingSnap.docs
    .map((d) => d.data() as GradeRecord)
    .find(
      (g) =>
        g.studentId === params.student.uid &&
        g.date === params.date &&
        Number(g.lessonOrder) === Number(params.lessonOrder)
    );

  if (duplicate) {
    throw new Error(
      `${studentName} uchun ${params.date} sanasi va ${params.lessonOrder}-dars tartibida allaqachon baho saqlangan (${duplicate.score} ball · ${duplicate.subject}). Bir sana va dars tartibi uchun dublikat baho qo‘yib bo‘lmaydi.`
    );
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'grades', gradeId), {
      id: gradeId,
      studentId: params.student.uid,
      studentName,
      classId: params.schoolClass.id,
      className: params.schoolClass.name,
      subject: clampStr(params.subject, FIELD_LIMITS.subjectMax),
      teacherId: params.teacher.uid,
      teacherName,
      homeroomTeacherId: homeroomId,
      score: params.score,
      date: params.date,
      lessonOrder: params.lessonOrder,
      comment: clampStr(params.comment, FIELD_LIMITS.commentMax),
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'students_roster', params.student.uid), {
      consecutiveZeros: nextConsecutiveZeros,
      updatedAt: serverTimestamp(),
    });

    if (zeroStreakTriggered) {
      const notifId = newId('notifications');
      const targetRecipient = homeroomId || 'admin';
      batch.set(doc(db, 'notifications', notifId), {
        id: notifId,
        recipientRole: homeroomId ? 'homeroom_teacher' : 'admin',
        recipientId: targetRecipient,
        type: 'zero_streak_alert',
        title: "Sinf rahbariga ogohlantirish: 3 ta ketma-ket 0 ball",
        message: `${studentName} (${params.schoolClass.name}) ketma-ket ${nextConsecutiveZeros} marta 0 ball (darsda qatnashmadi / faollik yo'q) oldi. Ota-ona va o'quvchi bilan bog'lanish tavsiya etiladi.`,
        studentId: params.student.uid,
        studentName,
        classId: params.schoolClass.id,
        className: params.schoolClass.name,
        isRead: false,
        createdBy: params.teacher.uid,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();

    await applyStudentRankingDelta({
      student: {
        uid: params.student.uid,
        firstName: params.student.firstName,
        lastName: params.student.lastName,
        classId: params.schoolClass.id,
        className: params.schoolClass.name,
      },
      deltaSum: params.score,
      deltaCount: 1,
      subject: params.subject,
    });

    await writeAuditLog({
      actorId: params.teacher.uid,
      actorName: teacherName,
      actorRole: params.teacher.role,
      action: params.score === 0 ? '0 ball (qatnashmadi) qo‘yildi' : `${params.score} ball qo‘yildi`,
      entityType: 'grade',
      entityId: gradeId,
      studentId: params.student.uid,
      classId: params.schoolClass.id,
      details: `${studentName} (${params.schoolClass.name}) · ${params.subject} · ${params.score} ball${
        params.comment ? ` (${params.comment})` : ''
      }${zeroStreakTriggered ? ' · Sinf rahbariga avtomatik bildirishnoma yuborildi!' : ''}`,
    });

    return { zeroStreakTriggered };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `grades/${gradeId}`);
  }
}

export async function recordBehaviorByTeacher(params: {
  teacher: UserAccount;
  student: StudentRoster;
  schoolClass: SchoolClass;
  severity: BehaviorSeverity;
  reason: string;
  date: string;
}): Promise<{ psychologistNotified: boolean }> {
  const logId = newId('behavior_logs');
  const teacherName = `${params.teacher.firstName} ${params.teacher.lastName}`;
  const studentName = `${params.student.firstName} ${params.student.lastName}`;
  const homeroomId = params.schoolClass.homeroomTeacherId || '';
  const nextRedFlags =
    params.severity === 'red_flag'
      ? (params.student.activeRedFlags || 0) + 1
      : params.student.activeRedFlags || 0;
  const psychologistNotified = params.severity === 'red_flag' && nextRedFlags >= 3;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'behavior_logs', logId), {
      id: logId,
      studentId: params.student.uid,
      studentName,
      classId: params.schoolClass.id,
      className: params.schoolClass.name,
      teacherId: params.teacher.uid,
      teacherName,
      homeroomTeacherId: homeroomId,
      severity: params.severity,
      reason: clampStr(params.reason, FIELD_LIMITS.reasonMax),
      date: params.date,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (params.severity === 'red_flag') {
      batch.update(doc(db, 'students_roster', params.student.uid), {
        activeRedFlags: nextRedFlags,
        updatedAt: serverTimestamp(),
      });
    }

    if (psychologistNotified) {
      const notifId = newId('notifications');
      const caseId = newId('inspector_cases');
      batch.set(doc(db, 'notifications', notifId), {
        id: notifId,
        recipientRole: 'psychologist',
        recipientId: 'psychologist',
        type: 'red_flag_alert',
        title: "Maktab mas'uliga ogohlantirish: 3+ qizil belgi",
        message: `${studentName} (${params.schoolClass.name}) jami ${nextRedFlags} ta qizil ogohlantirish belgisini oldi. Holatni tekshirib, zarurat tug'ilganda Profilaktika inspektoriga yo'naltirish uchun tasdiqlang.`,
        studentId: params.student.uid,
        studentName,
        classId: params.schoolClass.id,
        className: params.schoolClass.name,
        isRead: false,
        createdBy: params.teacher.uid,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'inspector_cases', caseId), {
        id: caseId,
        studentId: params.student.uid,
        studentName,
        classId: params.schoolClass.id,
        className: params.schoolClass.name,
        redFlagCount: nextRedFlags,
        triggerReason: clampStr(params.reason, 500),
        status: 'pending_review',
        createdBy: params.teacher.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    const severityLabel =
      params.severity === 'red_flag'
        ? 'Qizil ogohlantirish belgisi'
        : params.severity === 'warning'
          ? 'Ogohlantirish'
          : 'Ijobiy xulq-atvor';

    await writeAuditLog({
      actorId: params.teacher.uid,
      actorName: teacherName,
      actorRole: params.teacher.role,
      action: `${severityLabel} qo‘yildi`,
      entityType: 'behavior',
      entityId: logId,
      studentId: params.student.uid,
      classId: params.schoolClass.id,
      details: `${studentName} (${params.schoolClass.name}) · ${severityLabel}: ${params.reason}${
        psychologistNotified ? " · Maktab mas'uliga tekshiruv uchun yuborildi!" : ''
      }`,
    });

    return { psychologistNotified };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `behavior_logs/${logId}`);
  }
}

// ==========================================
// INSPECTOR CASE VERIFICATION & ACTIONS
// ==========================================

export async function forwardCaseToInspectorByAdmin(params: {
  admin: UserAccount;
  inspectorCase: InspectorCase;
  inspector: UserAccount;
  officialNote: string;
}): Promise<void> {
  const adminName = `${params.admin.firstName} ${params.admin.lastName}`;
  const inspectorName = `${params.inspector.firstName} ${params.inspector.lastName}`;
  const notifId = newId('notifications');

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'inspector_cases', params.inspectorCase.id), {
      status: 'forwarded_to_inspector',
      officialNote: clampStr(params.officialNote, 600),
      verifiedByUid: params.admin.uid,
      verifiedByName: clampStr(adminName, 160),
      inspectorUid: params.inspector.uid,
      inspectorName: clampStr(inspectorName, 160),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'notifications', notifId), {
      id: notifId,
      recipientRole: 'inspector',
      recipientId: params.inspector.uid,
      type: 'inspector_case_forwarded',
      title: `Tasdiqlangan ogohlantirish: ${params.inspectorCase.studentName}`,
      message: `${params.inspectorCase.studentName} (${params.inspectorCase.className}) · ${params.inspectorCase.redFlagCount} ta qizil belgi. Mas'ul izohi: ${params.officialNote}`,
      studentId: params.inspectorCase.studentId,
      studentName: params.inspectorCase.studentName,
      classId: params.inspectorCase.classId,
      className: params.inspectorCase.className,
      isRead: false,
      createdBy: params.admin.uid,
      createdAt: serverTimestamp(),
    });

    await batch.commit();

    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: adminName,
      actorRole: 'admin',
      action: 'Holat inspektorga tasdiqlandi',
      entityType: 'inspector_case',
      entityId: params.inspectorCase.id,
      studentId: params.inspectorCase.studentId,
      classId: params.inspectorCase.classId,
      details: `${params.inspectorCase.studentName} (${params.inspectorCase.className}) bo'yicha holat ${inspectorName} ga yuborildi. Izoh: ${params.officialNote}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `inspector_cases/${params.inspectorCase.id}`);
  }
}

export async function dismissInspectorCaseByAdmin(params: {
  admin: UserAccount;
  inspectorCase: InspectorCase;
  officialNote: string;
}): Promise<void> {
  const adminName = `${params.admin.firstName} ${params.admin.lastName}`;
  try {
    await updateDoc(doc(db, 'inspector_cases', params.inspectorCase.id), {
      status: 'dismissed',
      officialNote: clampStr(params.officialNote, 600),
      verifiedByUid: params.admin.uid,
      verifiedByName: clampStr(adminName, 160),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: adminName,
      actorRole: 'admin',
      action: 'Holat maktab ichida hal qilindi',
      entityType: 'inspector_case',
      entityId: params.inspectorCase.id,
      studentId: params.inspectorCase.studentId,
      classId: params.inspectorCase.classId,
      details: `${params.inspectorCase.studentName}: ${params.officialNote}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `inspector_cases/${params.inspectorCase.id}`);
  }
}

export async function recordInspectorAction(params: {
  inspector: UserAccount;
  inspectorCase: InspectorCase;
  actionType: string;
  notes: string;
  nextStatus: 'in_progress' | 'closed';
}): Promise<void> {
  const inspectorName = `${params.inspector.firstName} ${params.inspector.lastName}`;
  const actionId = newId('inspector_actions');

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'inspector_actions', actionId), {
      id: actionId,
      caseId: params.inspectorCase.id,
      studentId: params.inspectorCase.studentId,
      studentName: params.inspectorCase.studentName,
      className: params.inspectorCase.className,
      inspectorUid: params.inspector.uid,
      inspectorName: clampStr(inspectorName, 160),
      actionType: clampStr(params.actionType, 100),
      notes: clampStr(params.notes, 600),
      createdAt: serverTimestamp(),
    });

    batch.update(doc(db, 'inspector_cases', params.inspectorCase.id), {
      status: params.nextStatus,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    await writeAuditLog({
      actorId: params.inspector.uid,
      actorName: inspectorName,
      actorRole: 'inspector',
      action: `Inspektor chorasi: ${params.actionType}`,
      entityType: 'inspector_case',
      entityId: params.inspectorCase.id,
      studentId: params.inspectorCase.studentId,
      classId: params.inspectorCase.classId,
      details: `${params.inspectorCase.studentName} (${params.inspectorCase.className}): ${params.notes}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `inspector_actions/${actionId}`);
  }
}

// ==========================================
// APPEALS & NOTIFICATIONS
// ==========================================

export async function submitAppealByStudent(params: {
  student: UserAccount;
  targetType: 'grade' | 'behavior';
  targetId: string;
  targetSummary: string;
  teacherId: string;
  teacherName: string;
  reason: string;
}): Promise<void> {
  const appealId = newId('appeals');
  const notifId = newId('notifications');
  const studentName = `${params.student.firstName} ${params.student.lastName}`;
  const classId = params.student.classId || '';
  const className = params.student.className || '';

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'appeals', appealId), {
      id: appealId,
      studentId: params.student.uid,
      studentName,
      classId,
      className,
      targetType: params.targetType,
      targetId: params.targetId,
      targetSummary: clampStr(params.targetSummary, 250),
      teacherId: params.teacherId,
      teacherName: clampStr(params.teacherName, 160),
      reason: clampStr(params.reason, FIELD_LIMITS.appealReasonMax),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const targetCollection = params.targetType === 'grade' ? 'grades' : 'behavior_logs';
    batch.update(doc(db, targetCollection, params.targetId), {
      status: 'appealed',
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'notifications', notifId), {
      id: notifId,
      recipientRole: 'teacher',
      recipientId: params.teacherId,
      type: 'appeal_created',
      title: "O'quvchidan yangi e'tiroz kelib tushdi",
      message: `${studentName} (${className}) "${params.targetSummary}" yuzasidan e'tiroz bildirdi: ${params.reason}`,
      studentId: params.student.uid,
      studentName,
      classId,
      className,
      isRead: false,
      createdBy: params.student.uid,
      createdAt: serverTimestamp(),
    });

    await batch.commit();

    await writeAuditLog({
      actorId: params.student.uid,
      actorName: studentName,
      actorRole: 'student',
      action: "E'tiroz yuborildi",
      entityType: 'appeal',
      entityId: appealId,
      studentId: params.student.uid,
      classId,
      details: `${params.targetSummary} bo'yicha e'tiroz: ${params.reason}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `appeals/${appealId}`);
  }
}

export async function resolveAppealByStaff(params: {
  resolver: UserAccount;
  appeal: AppealRecord;
  decision: 'approved' | 'rejected';
  resolutionNote: string;
  revisedScore?: number;
}): Promise<void> {
  const resolverName = `${params.resolver.firstName} ${params.resolver.lastName}`;
  const notifId = newId('notifications');

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'appeals', params.appeal.id), {
      status: params.decision,
      resolutionNote: clampStr(params.resolutionNote, 400),
      resolvedBy: params.resolver.uid,
      updatedAt: serverTimestamp(),
    });

    let gradeScoreDelta: { oldScore: number; newScore: number; subject?: string } | null = null;
    if (params.appeal.targetType === 'grade') {
      const gradeRef = doc(db, 'grades', params.appeal.targetId);
      const gradeSnap = await getDoc(gradeRef);
      if (gradeSnap.exists()) {
        const gradeData = gradeSnap.data() as GradeRecord;
        const currentScore = gradeData.score;
        const gradeUpdate: Record<string, unknown> = {
          status: params.decision === 'approved' ? 'revised' : 'active',
          updatedAt: serverTimestamp(),
        };
        if (params.decision === 'approved' && typeof params.revisedScore === 'number') {
          gradeUpdate.score = params.revisedScore;
          gradeUpdate.comment = clampStr(`E'tiroz asosida qayta ko'rildi: ${params.resolutionNote}`, FIELD_LIMITS.commentMax);
          gradeScoreDelta = { oldScore: currentScore, newScore: params.revisedScore, subject: gradeData.subject };
        }
        batch.update(gradeRef, gradeUpdate);
      }
    } else {
      batch.update(doc(db, 'behavior_logs', params.appeal.targetId), {
        status: params.decision === 'approved' ? 'resolved' : 'active',
        updatedAt: serverTimestamp(),
      });
      if (params.decision === 'approved') {
        const studentSnap = await getDoc(doc(db, 'students_roster', params.appeal.studentId));
        if (studentSnap.exists()) {
          const s = studentSnap.data() as StudentRoster;
          if (s.activeRedFlags > 0) {
            batch.update(doc(db, 'students_roster', params.appeal.studentId), {
              activeRedFlags: Math.max(0, s.activeRedFlags - 1),
              updatedAt: serverTimestamp(),
            });
          }
        }
      }
    }

    batch.set(doc(db, 'notifications', notifId), {
      id: notifId,
      recipientRole: 'student',
      recipientId: params.appeal.studentId,
      type: 'appeal_resolved',
      title:
        params.decision === 'approved'
          ? "E'tirozingiz qanoatlantirildi"
          : "E'tirozingiz rad etildi",
      message: `${params.appeal.targetSummary} bo'yicha murojaatingiz ko'rib chiqildi: ${params.resolutionNote}`,
      studentId: params.appeal.studentId,
      studentName: params.appeal.studentName,
      classId: params.appeal.classId,
      className: params.appeal.className,
      isRead: false,
      createdBy: params.resolver.uid,
      createdAt: serverTimestamp(),
    });

    await batch.commit();

    if (gradeScoreDelta && gradeScoreDelta.newScore !== gradeScoreDelta.oldScore) {
      const nameParts = params.appeal.studentName.trim().split(/\s+/);
      await applyStudentRankingDelta({
        student: {
          uid: params.appeal.studentId,
          firstName: nameParts[0] || params.appeal.studentName,
          lastName: nameParts.slice(1).join(' ') || nameParts[0] || '-',
          classId: params.appeal.classId,
          className: params.appeal.className,
        },
        deltaSum: gradeScoreDelta.newScore - gradeScoreDelta.oldScore,
        deltaCount: 0,
        fallbackNewScore: gradeScoreDelta.newScore,
        subject: gradeScoreDelta.subject,
      });
    }

    await writeAuditLog({
      actorId: params.resolver.uid,
      actorName: resolverName,
      actorRole: params.resolver.role,
      action: params.decision === 'approved' ? "E'tiroz qanoatlantirildi" : "E'tiroz rad etildi",
      entityType: 'appeal',
      entityId: params.appeal.id,
      studentId: params.appeal.studentId,
      classId: params.appeal.classId,
      details: `${params.appeal.targetSummary}: ${params.resolutionNote}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `appeals/${params.appeal.id}`);
  }
}

export async function markNotificationRead(notif: NotificationItem): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notif.id), { isRead: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notif.id}`);
  }
}

export async function updateGradeByStaff(params: {
  actor: UserAccount;
  grade: GradeRecord;
  newScore: number;
  comment: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'grades', params.grade.id), {
      score: params.newScore,
      comment: clampStr(params.comment, FIELD_LIMITS.commentMax),
      status: 'revised',
      updatedAt: serverTimestamp(),
    });

    if (params.newScore !== params.grade.score) {
      const nameParts = params.grade.studentName.trim().split(/\s+/);
      await applyStudentRankingDelta({
        student: {
          uid: params.grade.studentId,
          firstName: nameParts[0] || params.grade.studentName,
          lastName: nameParts.slice(1).join(' ') || nameParts[0] || '-',
          classId: params.grade.classId,
          className: params.grade.className,
        },
        deltaSum: params.newScore - params.grade.score,
        deltaCount: 0,
        fallbackNewScore: params.newScore,
        subject: params.grade.subject,
      });
    }

    await writeAuditLog({
      actorId: params.actor.uid,
      actorName: `${params.actor.firstName} ${params.actor.lastName}`,
      actorRole: params.actor.role,
      action: 'Baho tahrirlandi',
      entityType: 'grade',
      entityId: params.grade.id,
      studentId: params.grade.studentId,
      classId: params.grade.classId,
      details: `${params.grade.studentName} (${params.grade.subject}): ${params.grade.score} -> ${params.newScore} ball. Izoh: ${params.comment}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `grades/${params.grade.id}`);
  }
}

// ==========================================
// GRADING SYSTEM BACKUP & FULL RESET (ADMIN ONLY)
// ==========================================

function formatTimestampIso(ts?: { toDate?: () => Date } | null): string | null {
  if (ts && typeof ts.toDate === 'function') {
    return ts.toDate().toISOString();
  }
  return null;
}

export function triggerJsonDownload(fileName: string, jsonContent: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function buildBackupFileName(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(
    now.getHours()
  )}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  return `131-idum-baholar-zaxira-${stamp}.json`;
}

export async function createGradesBackupByAdmin(admin: UserAccount): Promise<{
  fileName: string;
  json: string;
  snapshot: GradeBackupSnapshot;
}> {
  if (admin.role !== 'admin') {
    throw new Error('Faqat administrator baholar zaxira nusxasini yarata oladi.');
  }

  try {
    const [gradesSnap, zeroAlertsSnap, zeroRosterSnap] = await Promise.all([
      getDocs(collection(db, 'grades')),
      getDocs(query(collection(db, 'notifications'), where('type', '==', 'zero_streak_alert'))),
      getDocs(query(collection(db, 'students_roster'), where('consecutiveZeros', '>', 0))),
    ]);

    const gradesList = gradesSnap.docs.map((d) => {
      const data = d.data() as GradeRecord;
      const { createdAt, updatedAt, ...rest } = data;
      return {
        ...rest,
        createdAt: formatTimestampIso(createdAt),
        updatedAt: formatTimestampIso(updatedAt),
      };
    });

    const alertsList = zeroAlertsSnap.docs.map((d) => {
      const data = d.data() as NotificationItem;
      const { createdAt, ...rest } = data;
      return {
        ...rest,
        createdAt: formatTimestampIso(createdAt),
      };
    });

    const rosterZeroList = zeroRosterSnap.docs.map((d) => {
      const data = d.data() as StudentRoster;
      return {
        uid: data.uid,
        firstName: data.firstName,
        lastName: data.lastName,
        classId: data.classId,
        className: data.className,
        consecutiveZeros: data.consecutiveZeros,
      };
    });

    const snapshot: GradeBackupSnapshot = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      exportedBy: {
        uid: admin.uid,
        name: `${admin.firstName} ${admin.lastName}`,
        email: admin.email,
      },
      summary: {
        gradesCount: gradesList.length,
        zeroStreakAlertsCount: alertsList.length,
        studentsWithZeroStreakCount: rosterZeroList.length,
      },
      grades: gradesList,
      zeroStreakNotifications: alertsList,
      studentsZeroStreakSnapshot: rosterZeroList,
    };

    const fileName = buildBackupFileName();
    const json = JSON.stringify(snapshot, null, 2);
    return { fileName, json, snapshot };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'grades');
  }
}

export async function resetAllGradesByAdmin(admin: UserAccount): Promise<ResetGradesResult> {
  if (admin.role !== 'admin') {
    throw new Error('Faqat administrator baholar tizimini qayta boshlashi mumkin.');
  }

  try {
    // 1. Fetch fresh snapshots of ONLY grades, zero_streak_alert notifications, students with consecutiveZeros > 0, and student_rankings
    const [gradesSnap, zeroAlertsSnap, zeroRosterSnap, rankingsSnap] = await Promise.all([
      getDocs(collection(db, 'grades')),
      getDocs(query(collection(db, 'notifications'), where('type', '==', 'zero_streak_alert'))),
      getDocs(query(collection(db, 'students_roster'), where('consecutiveZeros', '>', 0))),
      getDocs(collection(db, 'student_rankings')),
    ]);

    // 2. Build & download complete JSON backup BEFORE deleting anything
    const gradesList = gradesSnap.docs.map((d) => {
      const data = d.data() as GradeRecord;
      const { createdAt, updatedAt, ...rest } = data;
      return {
        ...rest,
        createdAt: formatTimestampIso(createdAt),
        updatedAt: formatTimestampIso(updatedAt),
      };
    });

    const alertsList = zeroAlertsSnap.docs.map((d) => {
      const data = d.data() as NotificationItem;
      const { createdAt, ...rest } = data;
      return {
        ...rest,
        createdAt: formatTimestampIso(createdAt),
      };
    });

    const rosterZeroList = zeroRosterSnap.docs.map((d) => {
      const data = d.data() as StudentRoster;
      return {
        uid: data.uid,
        firstName: data.firstName,
        lastName: data.lastName,
        classId: data.classId,
        className: data.className,
        consecutiveZeros: data.consecutiveZeros,
      };
    });

    const snapshot: GradeBackupSnapshot = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      exportedBy: {
        uid: admin.uid,
        name: `${admin.firstName} ${admin.lastName}`,
        email: admin.email,
      },
      summary: {
        gradesCount: gradesList.length,
        zeroStreakAlertsCount: alertsList.length,
        studentsWithZeroStreakCount: rosterZeroList.length,
      },
      grades: gradesList,
      zeroStreakNotifications: alertsList,
      studentsZeroStreakSnapshot: rosterZeroList,
    };

    const backupFileName = buildBackupFileName();
    const backupJson = JSON.stringify(snapshot, null, 2);
    triggerJsonDownload(backupFileName, backupJson);

    // 3. Prepare chunked batch operations (max 400 per commit, Firestore limit is 500)
    type BatchOp =
      | { kind: 'delete'; ref: ReturnType<typeof doc> }
      | { kind: 'resetZero'; ref: ReturnType<typeof doc> }
      | { kind: 'resetRanking'; ref: ReturnType<typeof doc> };

    const ops: BatchOp[] = [
      ...gradesSnap.docs.map((d) => ({ kind: 'delete' as const, ref: d.ref })),
      ...zeroAlertsSnap.docs.map((d) => ({ kind: 'delete' as const, ref: d.ref })),
      ...zeroRosterSnap.docs.map((d) => ({ kind: 'resetZero' as const, ref: d.ref })),
      ...rankingsSnap.docs.map((d) => ({ kind: 'resetRanking' as const, ref: d.ref })),
    ];

    const CHUNK_SIZE = 400;
    for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
      const chunk = ops.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const op of chunk) {
        if (op.kind === 'delete') {
          batch.delete(op.ref);
        } else if (op.kind === 'resetZero') {
          batch.update(op.ref, {
            consecutiveZeros: 0,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.update(op.ref, {
            averageScore: 0,
            totalScoreSum: 0,
            gradesCount: 0,
            subjectStats: {},
            updatedAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
    }

    // 4. Write audit log entry
    await writeAuditLog({
      actorId: admin.uid,
      actorName: `${admin.firstName} ${admin.lastName}`,
      actorRole: 'admin',
      action: 'Baholar tizimi to‘liq qayta boshlandi',
      entityType: 'settings',
      entityId: 'grades_reset',
      details: `${gradesSnap.size} ta baho, ${zeroAlertsSnap.size} ta 0-ball ogohlantirishi tozalandi; ${zeroRosterSnap.size} nafar o'quvchining ketma-ket 0 hisoblagichi 0 ga tushirildi. Zaxira: ${backupFileName}`,
    });

    return {
      backupFileName,
      backupJson,
      deletedGradesCount: gradesSnap.size,
      deletedZeroStreakAlertsCount: zeroAlertsSnap.size,
      resetStudentStreakCount: zeroRosterSnap.size,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'grades');
  }
}

// ==========================================
// IMAGE COMPRESSION UTILITY (FOR EVENTS & NEWS)
// ==========================================

export async function compressImageFileToDataUrl(
  file: File,
  maxWidth = 960,
  maxCharLen = 240000
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Rasmni o'qib bo'lmadi."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Noto'g'ri rasm formati."));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Rasmni qayta ishlash imkoni bo‘lmadi.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        let quality = 0.82;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > maxCharLen && quality > 0.3) {
          quality -= 0.12;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }

        if (dataUrl.length > FIELD_LIMITS.imageUrlMax) {
          canvas.width = Math.round(canvas.width * 0.65);
          canvas.height = Math.round(canvas.height * 0.65);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          dataUrl = canvas.toDataURL('image/jpeg', 0.65);
        }

        if (dataUrl.length > FIELD_LIMITS.imageUrlMax) {
          reject(new Error('Rasm hajmi juda katta. Kichikroq rasm tanlang.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

// ==========================================
// STUDENT RANKINGS SYNC & TRANSACTIONAL UPDATES
// ==========================================

export async function applyStudentRankingDelta(params: {
  student: {
    uid: string;
    firstName: string;
    lastName: string;
    classId: string;
    className: string;
  };
  deltaSum: number;
  deltaCount: number;
  fallbackNewScore?: number;
  subject?: string;
}): Promise<void> {
  const rankingRef = doc(db, 'student_rankings', params.student.uid);
  const subjKey = params.subject ? clampStr(params.subject, FIELD_LIMITS.subjectMax) : '';
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(rankingRef);
      if (snap.exists()) {
        const cur = snap.data() as StudentRanking;
        const nextCount = Math.max(0, (cur.gradesCount || 0) + params.deltaCount);
        const nextSum = Math.max(0, (cur.totalScoreSum || 0) + params.deltaSum);
        const nextAvg = nextCount > 0 ? Math.round((nextSum / nextCount) * 100) / 100 : 0;
        const nextSubjectStats: Record<string, { sum: number; count: number; avg: number }> = {
          ...(cur.subjectStats || {}),
        };
        if (subjKey) {
          const prevSub = nextSubjectStats[subjKey] || { sum: 0, count: 0, avg: 0 };
          const nextSubCount = Math.max(0, prevSub.count + params.deltaCount);
          const nextSubSum = Math.max(0, prevSub.sum + params.deltaSum);
          const nextSubAvg = nextSubCount > 0 ? Math.round((nextSubSum / nextSubCount) * 100) / 100 : 0;
          nextSubjectStats[subjKey] = {
            sum: nextSubSum,
            count: nextSubCount,
            avg: Math.min(5, Math.max(0, nextSubAvg)),
          };
        }
        tx.update(rankingRef, {
          averageScore: Math.min(5, Math.max(0, nextAvg)),
          totalScoreSum: nextSum,
          gradesCount: nextCount,
          subjectStats: nextSubjectStats,
          updatedAt: serverTimestamp(),
        });
      } else {
        const initCount = params.deltaCount > 0 ? params.deltaCount : params.fallbackNewScore !== undefined ? 1 : 0;
        const initSum =
          params.deltaCount > 0
            ? Math.max(0, params.deltaSum)
            : params.fallbackNewScore !== undefined
              ? Math.max(0, params.fallbackNewScore)
              : 0;
        const initAvg = initCount > 0 ? Math.round((initSum / initCount) * 100) / 100 : 0;
        const initSubjectStats: Record<string, { sum: number; count: number; avg: number }> = {};
        if (subjKey && initCount > 0) {
          initSubjectStats[subjKey] = {
            sum: initSum,
            count: initCount,
            avg: Math.min(5, Math.max(0, initAvg)),
          };
        }
        tx.set(rankingRef, {
          studentId: params.student.uid,
          firstName: clampStr(params.student.firstName, FIELD_LIMITS.nameMax),
          lastName: clampStr(params.student.lastName, FIELD_LIMITS.nameMax),
          classId: params.student.classId,
          className: clampStr(params.student.className, FIELD_LIMITS.classNameMax),
          averageScore: Math.min(5, Math.max(0, initAvg)),
          totalScoreSum: initSum,
          gradesCount: initCount,
          subjectStats: initSubjectStats,
          isActive: true,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `student_rankings/${params.student.uid}`);
  }
}

export async function syncAllStudentRankingsByAdmin(
  roster: StudentRoster[],
  grades: GradeRecord[],
  existingRankings: StudentRanking[]
): Promise<void> {
  const statsMap = new Map<
    string,
    { sum: number; count: number; subjects: Record<string, { sum: number; count: number; avg: number }> }
  >();
  for (const g of grades) {
    const prev = statsMap.get(g.studentId) || { sum: 0, count: 0, subjects: {} };
    const subjKey = (g.subject || '').trim();
    if (subjKey) {
      const prevSub = prev.subjects[subjKey] || { sum: 0, count: 0, avg: 0 };
      const nextSubSum = prevSub.sum + g.score;
      const nextSubCount = prevSub.count + 1;
      prev.subjects[subjKey] = {
        sum: nextSubSum,
        count: nextSubCount,
        avg: Math.min(5, Math.max(0, Math.round((nextSubSum / nextSubCount) * 100) / 100)),
      };
    }
    statsMap.set(g.studentId, {
      sum: prev.sum + g.score,
      count: prev.count + 1,
      subjects: prev.subjects,
    });
  }

  const existingMap = new Map(existingRankings.map((r) => [r.studentId, r]));
  const activeRoster = roster.filter((s) => s.status === 'approved' && s.classId);

  type RankOp =
    | { kind: 'set'; id: string; data: Record<string, unknown> }
    | { kind: 'delete'; id: string };

  const ops: RankOp[] = [];
  const activeIds = new Set<string>();

  for (const s of activeRoster) {
    activeIds.add(s.uid);
    const stat = statsMap.get(s.uid) || { sum: 0, count: 0, subjects: {} };
    const avg = stat.count > 0 ? Math.round((stat.sum / stat.count) * 100) / 100 : 0;
    const existing = existingMap.get(s.uid);

    const existingSubJson = JSON.stringify(existing?.subjectStats || {});
    const nextSubJson = JSON.stringify(stat.subjects);

    if (
      !existing ||
      existing.firstName !== s.firstName ||
      existing.lastName !== s.lastName ||
      existing.classId !== s.classId ||
      existing.className !== s.className ||
      existing.gradesCount !== stat.count ||
      existing.totalScoreSum !== stat.sum ||
      Math.abs(existing.averageScore - avg) > 0.001 ||
      existingSubJson !== nextSubJson ||
      !existing.isActive
    ) {
      ops.push({
        kind: 'set',
        id: s.uid,
        data: {
          studentId: s.uid,
          firstName: clampStr(s.firstName, FIELD_LIMITS.nameMax),
          lastName: clampStr(s.lastName, FIELD_LIMITS.nameMax),
          classId: s.classId,
          className: clampStr(s.className, FIELD_LIMITS.classNameMax),
          averageScore: Math.min(5, Math.max(0, avg)),
          totalScoreSum: stat.sum,
          gradesCount: stat.count,
          subjectStats: stat.subjects,
          isActive: true,
          updatedAt: serverTimestamp(),
        },
      });
    }
  }

  for (const existing of existingRankings) {
    if (!activeIds.has(existing.studentId)) {
      ops.push({ kind: 'delete', id: existing.studentId });
    }
  }

  if (ops.length === 0) return;

  try {
    const CHUNK_SIZE = 350;
    for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
      const chunk = ops.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const op of chunk) {
        const ref = doc(db, 'student_rankings', op.id);
        if (op.kind === 'set') {
          batch.set(ref, op.data);
        } else {
          batch.delete(ref);
        }
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'student_rankings');
  }
}

// ==========================================
// SCHOOL EVENTS & ATOMIC STUDENT REGISTRATION
// ==========================================

export async function saveSchoolEventByAdmin(params: {
  admin: UserAccount;
  existingEvent?: SchoolEvent | null;
  title: string;
  description: string;
  imageUrl?: string;
  date: string;
  time: string;
  location: string;
  totalCapacity: number;
  perClassLimit: number;
  isPublished: boolean;
}): Promise<string> {
  const id = params.existingEvent?.id || newId('events');
  const title = clampStr(params.title, FIELD_LIMITS.eventTitleMax);
  const description = clampStr(params.description, FIELD_LIMITS.eventDescMax);
  const location = clampStr(params.location, 160);
  const time = clampStr(params.time, 40);
  const imageUrl = (params.imageUrl || '').trim().slice(0, FIELD_LIMITS.imageUrlMax);
  const totalCapacity = Math.max(params.existingEvent?.registeredCount || 1, Math.min(5000, params.totalCapacity));
  const perClassLimit = Math.max(1, Math.min(500, params.perClassLimit));

  try {
    if (params.existingEvent) {
      await updateDoc(doc(db, 'events', id), {
        title,
        description,
        imageUrl,
        date: params.date,
        time,
        location,
        totalCapacity,
        perClassLimit,
        isPublished: params.isPublished,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'events', id), {
        id,
        title,
        description,
        imageUrl,
        date: params.date,
        time,
        location,
        totalCapacity,
        perClassLimit,
        registeredCount: 0,
        classCounts: {},
        isPublished: params.isPublished,
        createdBy: params.admin.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: `${params.admin.firstName} ${params.admin.lastName}`,
      actorRole: 'admin',
      action: params.existingEvent ? 'Tadbir tahrirlandi' : "Yangi tadbir qo'shildi",
      entityType: 'event',
      entityId: id,
      details: `${title} (${params.date} ${time}, joy: ${location}, limit: ${totalCapacity}, sinf limiti: ${perClassLimit}).`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `events/${id}`);
  }
}

export async function deleteSchoolEventByAdmin(admin: UserAccount, event: SchoolEvent): Promise<void> {
  try {
    const regsSnap = await getDocs(
      query(collection(db, 'event_registrations'), where('eventId', '==', event.id))
    );
    const batch = writeBatch(db);
    batch.delete(doc(db, 'events', event.id));
    regsSnap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();

    await writeAuditLog({
      actorId: admin.uid,
      actorName: `${admin.firstName} ${admin.lastName}`,
      actorRole: 'admin',
      action: "Tadbir o'chirildi",
      entityType: 'event',
      entityId: event.id,
      details: `${event.title} tadbiri va unga bog'liq ${regsSnap.size} ta ro'yxat o'chirildi.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `events/${event.id}`);
  }
}

export async function registerStudentForEvent(params: {
  student: UserAccount;
  eventId: string;
}): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Tadbirda qatnashish uchun avval tizimga kiring.');
  }
  const uid = currentUser.uid;
  if (params.student.uid && params.student.uid !== uid) {
    throw new Error('Foydalanuvchi sessiyasi mos kelmadi. Sahifani yangilab qayta kiring.');
  }

  const regId = `${params.eventId}_${uid}`;
  const userRef = doc(db, 'users', uid);
  const eventRef = doc(db, 'events', params.eventId);
  const regRef = doc(db, 'event_registrations', regId);

  let eventTitle = '';
  let resolvedClassId = params.student.classId || '';
  let resolvedClassName = clampStr(params.student.className || '', FIELD_LIMITS.classNameMax);
  let studentName = clampStr(
    `${params.student.firstName || ''} ${params.student.lastName || ''}`.trim() || "O'quvchi",
    160
  );

  try {
    await runTransaction(db, async (tx) => {
      const [userSnap, eventSnap, regSnap] = await Promise.all([
        tx.get(userRef),
        tx.get(eventRef),
        tx.get(regRef),
      ]);

      if (!userSnap.exists()) {
        throw new Error('Foydalanuvchi profili topilmadi.');
      }

      const liveUser = userSnap.data() as UserAccount;
      if (liveUser.status !== 'approved') {
        throw new Error("Tadbirda qatnashish uchun hisobingiz administrator tomonidan tasdiqlangan bo'lishi kerak.");
      }
      if (liveUser.role !== 'student') {
        throw new Error("Tadbirlarga faqat o'quvchi hisoblari ro'yxatdan o'tishi mumkin.");
      }

      const classId = liveUser.classId || params.student.classId || '';
      const className = clampStr(
        liveUser.className || params.student.className || '',
        FIELD_LIMITS.classNameMax
      );
      if (!classId || !className) {
        throw new Error("Tadbirda qatnashish uchun sinfingiz biriktirilgan bo'lishi kerak.");
      }

      resolvedClassId = classId;
      resolvedClassName = className;
      studentName = clampStr(
        `${liveUser.firstName || params.student.firstName || ''} ${liveUser.lastName || params.student.lastName || ''}`.trim() ||
          "O'quvchi",
        160
      );

      if (!eventSnap.exists()) {
        throw new Error('Ushbu tadbir topilmadi.');
      }
      if (regSnap.exists()) {
        throw new Error("Siz ushbu tadbirga allaqachon ro'yxatdan o'tgansiz.");
      }

      const eventData = eventSnap.data() as SchoolEvent;
      eventTitle = clampStr(eventData.title || 'Tadbir', FIELD_LIMITS.eventTitleMax);

      if (!eventData.isPublished) {
        throw new Error('Ushbu tadbir hozircha faol emas.');
      }
      if ((eventData.registeredCount || 0) >= eventData.totalCapacity) {
        throw new Error("Tadbir uchun barcha umumiy o'rinlar to'lgan.");
      }

      const currentClassCounts = eventData.classCounts || {};
      const currentClassCount = currentClassCounts[classId] || 0;
      if (currentClassCount >= eventData.perClassLimit) {
        throw new Error(
          `${className} sinfi uchun ajratilgan limit (${eventData.perClassLimit} nafar) to'lgan.`
        );
      }

      tx.set(regRef, {
        id: regId,
        eventId: params.eventId,
        eventTitle,
        studentId: uid,
        studentName,
        classId,
        className,
        createdAt: serverTimestamp(),
      });

      tx.update(eventRef, {
        registeredCount: (eventData.registeredCount || 0) + 1,
        classCounts: {
          ...currentClassCounts,
          [classId]: currentClassCount + 1,
        },
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof Error && !('code' in error && String((error as { code?: string }).code).includes('permission'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `event_registrations/${regId}`);
  }

  try {
    await writeAuditLog({
      actorId: uid,
      actorName: studentName,
      actorRole: 'student',
      action: "Tadbirga ro'yxatdan o'tdi",
      entityType: 'event',
      entityId: params.eventId,
      studentId: uid,
      classId: resolvedClassId,
      details: `${studentName} (${resolvedClassName}) "${eventTitle}" tadbirida qatnashish uchun yozildi.`,
    });
  } catch (auditError) {
    console.warn('Tadbir audit yozuvi saqlanmadi:', auditError);
  }
}

export async function removeEventRegistrationByAdmin(params: {
  admin: UserAccount;
  registration: EventRegistration;
}): Promise<void> {
  const eventRef = doc(db, 'events', params.registration.eventId);
  const regRef = doc(db, 'event_registrations', params.registration.id);

  try {
    await runTransaction(db, async (tx) => {
      const eventSnap = await tx.get(eventRef);
      tx.delete(regRef);
      if (eventSnap.exists()) {
        const eventData = eventSnap.data() as SchoolEvent;
        const currentCounts = { ...(eventData.classCounts || {}) };
        const classCount = currentCounts[params.registration.classId] || 0;
        if (classCount <= 1) {
          delete currentCounts[params.registration.classId];
        } else {
          currentCounts[params.registration.classId] = classCount - 1;
        }
        tx.update(eventRef, {
          registeredCount: Math.max(0, (eventData.registeredCount || 0) - 1),
          classCounts: currentCounts,
          updatedAt: serverTimestamp(),
        });
      }
    });

    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: `${params.admin.firstName} ${params.admin.lastName}`,
      actorRole: 'admin',
      action: "Tadbir ishtirokchisi o'chirildi",
      entityType: 'event',
      entityId: params.registration.eventId,
      studentId: params.registration.studentId,
      classId: params.registration.classId,
      details: `${params.registration.studentName} (${params.registration.className}) "${params.registration.eventTitle}" ro'yxatidan chiqarildi.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `event_registrations/${params.registration.id}`);
  }
}

// ==========================================
// ATTENDANCE MANAGEMENT (ADMIN & TEACHERS)
// ==========================================

const ATTENDANCE_STATUS_UZ: Record<AttendanceStatus, string> = {
  present: 'Keldi',
  absent: 'Kelmadi',
  excused: 'Sababli',
};

export function formatFirestoreErrorUz(error: unknown, fallback = 'Amalni bajarishda xatolik yuz berdi.'): string {
  if (!(error instanceof Error)) return fallback;
  const raw = error.message || '';
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as {
        error?: string;
        operationType?: string;
        path?: string;
        authInfo?: {
          userId?: string;
          email?: string | null;
          emailVerified?: boolean;
        };
      };
      const errText = (parsed.error || '').toLowerCase();
      if (errText.includes('permission') || errText.includes('insufficient')) {
        if (
          parsed.authInfo?.emailVerified === false &&
          parsed.authInfo?.email &&
          !parsed.authInfo.email.endsWith('@131idum.uz')
        ) {
          return `Ruxsat yetarli emas: emailingiz (${parsed.authInfo.email}) tasdiqlanmagan (emailVerified: false). Emailingizni tasdiqlang yoki Google orqali kiring.`;
        }
        if (parsed.path && parsed.path.startsWith('attendance')) {
          return 'Davomatni saqlashga ruxsat berilmadi. Kunlik davomatni faqat ushbu sinfga biriktirilgan sinf rahbari yoki tasdiqlangan administrator saqlashi mumkin.';
        }
        return `Firestore ruxsat xatosi (${parsed.operationType || 'write'} · ${parsed.path || 'baza'}). Hisobingiz roli va ruxsatlarini tekshiring.`;
      }
      if (parsed.error) return parsed.error;
    } catch {
      // fall through to raw message
    }
  }
  return raw || fallback;
}

export async function saveDailyAttendanceRecords(params: {
  actor: UserAccount;
  schoolClass: SchoolClass;
  date: string;
  entries: Array<{
    student: StudentRoster;
    status: AttendanceStatus;
    note?: string;
  }>;
}): Promise<{ savedCount: number; updatedCount: number; createdCount: number }> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(params.date)) {
    throw new Error('Sana formati noto‘g‘ri (YYYY-MM-DD bo‘lishi kerak).');
  }

  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Tizimga kirilmagan. Iltimos, qaytadan tizimga kiring.');
  }
  if (currentUser.uid !== params.actor.uid) {
    throw new Error('Foydalanuvchi sessiyasi mos kelmadi. Sahifani yangilab qayta kiring.');
  }

  if (params.entries.length === 0) {
    return { savedCount: 0, updatedCount: 0, createdCount: 0 };
  }

  let liveHomeroomId = params.schoolClass.homeroomTeacherId || '';
  try {
    const [liveUserSnap, liveClassSnap] = await Promise.all([
      getDoc(doc(db, 'users', currentUser.uid)),
      getDoc(doc(db, 'classes', params.schoolClass.id)),
    ]);

    if (!liveUserSnap.exists()) {
      throw new Error('Foydalanuvchi profili bazada topilmadi.');
    }
    const liveUser = liveUserSnap.data() as UserAccount;
    if (liveUser.status !== 'approved') {
      throw new Error('Hisobingiz hali tasdiqlanmagan.');
    }
    if (liveUser.role !== 'admin' && liveUser.role !== 'teacher') {
      throw new Error('O‘quvchilar va boshqa rollar davomat yozuvlarini o‘zgartira olmaydi.');
    }

    if (liveUser.role === 'admin') {
      const hasAdminAccess = await checkAdminRegistryAccess(currentUser);
      if (!hasAdminAccess) {
        if (!currentUser.emailVerified) {
          throw new Error(
            'Administrator huquqlari uchun emailingiz tasdiqlanmagan (emailVerified: false). «Emailni tasdiqlash» tugmasidan foydalaning yoki Google orqali kiring.'
          );
        }
        throw new Error('Administrator huquqi Firestore bazasida tasdiqlanmagan.');
      }
    }

    if (!liveClassSnap.exists()) {
      throw new Error('Tanlangan sinf Firestore bazasida topilmadi.');
    }
    const liveClass = liveClassSnap.data() as SchoolClass;
    liveHomeroomId = liveClass.homeroomTeacherId || '';

    if (liveUser.role === 'teacher' && liveHomeroomId !== currentUser.uid) {
      throw new Error(
        'Kunlik davomatni faqat ushbu sinfning sinf rahbari olishi mumkin. Boshqa sinflarga ruxsat yo‘q.'
      );
    }
  } catch (error) {
    if (error instanceof Error && !('code' in error)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, `classes/${params.schoolClass.id}`);
  }

  const validEntries = params.entries.filter((e) => e.student.classId === params.schoolClass.id);
  if (validEntries.length === 0) {
    throw new Error('Ushbu sinfga tegishli o‘quvchilar topilmadi.');
  }

  const actorName =
    clampStr(`${params.actor.firstName} ${params.actor.lastName}`, 160) ||
    currentUser.email ||
    'Foydalanuvchi';

  try {
    const docIds = validEntries.map((e) => `${params.date}_${e.student.uid}`);
    const existingSnaps = await Promise.all(docIds.map((id) => getDoc(doc(db, 'attendance', id))));

    let createdCount = 0;
    let updatedCount = 0;
    let presentCount = 0;
    let absentCount = 0;
    let excusedCount = 0;
    const changeSummaries: string[] = [];

    // Keep batch size small (<= 5) so Firestore Security Rules never exceed the
    // 20-document-access limit per multi-document writeBatch across large classes (e.g. 29+ students).
    const CHUNK_SIZE = 5;
    for (let i = 0; i < validEntries.length; i += CHUNK_SIZE) {
      const slice = validEntries.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);

      slice.forEach((item, idx) => {
        const globalIdx = i + idx;
        const attId = docIds[globalIdx];
        const snap = existingSnaps[globalIdx];
        const ref = doc(db, 'attendance', attId);
        const note = clampStr(item.note || '', FIELD_LIMITS.attendanceNoteMax);
        const studentName =
          clampStr(`${item.student.lastName} ${item.student.firstName}`, 160) || "O'quvchi";

        if (item.status === 'present') presentCount += 1;
        else if (item.status === 'absent') absentCount += 1;
        else excusedCount += 1;

        if (snap.exists()) {
          updatedCount += 1;
          const prevData = snap.data() as AttendanceRecord;
          const prevNote = (prevData.note || '').trim();
          if (prevData.status !== item.status || prevNote !== note.trim()) {
            const labelPrev = ATTENDANCE_STATUS_UZ[prevData.status] || prevData.status;
            const labelNext = ATTENDANCE_STATUS_UZ[item.status];
            changeSummaries.push(`${item.student.lastName} ${item.student.firstName[0] || ''}.: ${labelPrev} → ${labelNext}`);
          }
          batch.update(ref, {
            status: item.status,
            note,
            recordedBy: currentUser.uid,
            recordedByName: actorName,
            homeroomTeacherId: liveHomeroomId,
            updatedAt: serverTimestamp(),
          });
        } else {
          createdCount += 1;
          batch.set(ref, {
            id: attId,
            studentId: item.student.uid,
            studentName,
            classId: params.schoolClass.id,
            className: clampStr(params.schoolClass.name, FIELD_LIMITS.classNameMax),
            date: params.date,
            status: item.status,
            note,
            recordedBy: currentUser.uid,
            recordedByName: actorName,
            homeroomTeacherId: liveHomeroomId,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      });

      await batch.commit();
    }

    const actionLabel =
      updatedCount > 0 && createdCount === 0
        ? 'Kunlik davomat tahrirlandi'
        : updatedCount > 0
          ? 'Kunlik davomat yangilandi'
          : 'Kunlik davomat saqlandi';

    const baseDetail = `${params.schoolClass.name} (${params.date}): Keldi ${presentCount}, Kelmadi ${absentCount}, Sababli ${excusedCount} (jami ${validEntries.length} nafar).`;
    const diffPart = changeSummaries.length > 0 ? ` O‘zgarishlar: ${changeSummaries.join(', ')}` : '';
    const details = clampStr(`${baseDetail}${diffPart}`, 600);

    await writeAuditLog({
      actorId: currentUser.uid,
      actorName,
      actorRole: params.actor.role,
      action: actionLabel,
      entityType: 'attendance',
      entityId: `${params.schoolClass.id}_${params.date}`,
      classId: params.schoolClass.id,
      details,
    });

    return { savedCount: validEntries.length, updatedCount, createdCount };
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('{')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, 'attendance');
  }
}

// ==========================================
// SCHOOL NEWS MANAGEMENT (ADMIN ONLY)
// ==========================================

export async function saveSchoolNewsByAdmin(params: {
  admin: UserAccount;
  existingNews?: SchoolNews | null;
  title: string;
  summary?: string;
  content: string;
  imageUrl?: string;
  category: string;
  publishedDate: string;
  isPublished: boolean;
}): Promise<string> {
  const id = params.existingNews?.id || newId('school_news');
  const title = clampStr(params.title, FIELD_LIMITS.newsTitleMax);
  const summary = clampStr(params.summary || params.content.slice(0, 180), FIELD_LIMITS.newsSummaryMax);
  const content = clampStr(params.content, FIELD_LIMITS.newsContentMax);
  const category = clampStr(params.category || 'Yangilik', 60);
  const imageUrl = (params.imageUrl || '').trim().slice(0, FIELD_LIMITS.imageUrlMax);
  const authorName = clampStr(`${params.admin.firstName} ${params.admin.lastName}`, 160);

  try {
    if (params.existingNews) {
      await updateDoc(doc(db, 'school_news', id), {
        title,
        summary,
        content,
        imageUrl,
        category,
        publishedDate: params.publishedDate,
        isPublished: params.isPublished,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'school_news', id), {
        id,
        title,
        summary,
        content,
        imageUrl,
        category,
        publishedDate: params.publishedDate,
        authorId: params.admin.uid,
        authorName,
        isPublished: params.isPublished,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: authorName,
      actorRole: 'admin',
      action: params.existingNews ? 'Maktab yangiligi tahrirlandi' : "Maktab yangiligi qo'shildi",
      entityType: 'news',
      entityId: id,
      details: `${title} (${category}, ${params.publishedDate}).`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `school_news/${id}`);
  }
}

export async function deleteSchoolNewsByAdmin(admin: UserAccount, news: SchoolNews): Promise<void> {
  try {
    await deleteDoc(doc(db, 'school_news', news.id));
    await writeAuditLog({
      actorId: admin.uid,
      actorName: `${admin.firstName} ${admin.lastName}`,
      actorRole: 'admin',
      action: "Maktab yangiligi o'chirildi",
      entityType: 'news',
      entityId: news.id,
      details: `${news.title} yangiligi o'chirildi.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `school_news/${news.id}`);
  }
}

// ==========================================
// USER PROFILE, PHOTO UPLOAD & PRIVACY CONTROLS
// ==========================================

export interface ViewableUserProfile {
  uid: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  login?: string;
  email?: string;
  classId?: string;
  className?: string;
  subject?: string;
  photoUrl?: string;
  bio?: string;
  phone?: string;
  telegram?: string;
  phoneVisibility: ContactVisibility;
  telegramVisibility: ContactVisibility;
  phoneHiddenReason?: string;
  telegramHiddenReason?: string;
  interestsAndClubs?: string;
  preparingSubjects?: string;
  targetUniversity?: string;
  careerInterests?: string;
  isOwnProfile: boolean;
}

function normalizeTelegramHandle(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return clampStr(trimmed, FIELD_LIMITS.telegramMax);
  }
  const withoutAt = trimmed.replace(/^@+/, '');
  if (!withoutAt) return '';
  return clampStr(`@${withoutAt}`, FIELD_LIMITS.telegramMax);
}



function buildUserProfileDirectoryDoc(
  liveUser: UserAccount,
  overrides: {
    photoUrl: string;
    phone: string;
    telegram: string;
    bio: string;
    phoneVisibility: ContactVisibility;
    telegramVisibility: ContactVisibility;
    interestsAndClubs?: string;
    preparingSubjects?: string;
    targetUniversity?: string;
    careerInterests?: string;
  }
): Record<string, unknown> {
  const isStudent = liveUser.role === 'student';
  const directoryDoc: Record<string, unknown> = {
    uid: liveUser.uid,
    firstName: liveUser.firstName,
    lastName: liveUser.lastName,
    role: liveUser.role,
    photoUrl: overrides.photoUrl,
    bio: overrides.bio,
    publicPhone: overrides.phoneVisibility === 'public' ? overrides.phone : '',
    publicTelegram: overrides.telegramVisibility === 'public' ? overrides.telegram : '',
    phoneVisibility: overrides.phoneVisibility,
    telegramVisibility: overrides.telegramVisibility,
    isActive: true,
    updatedAt: serverTimestamp(),
  };
  if (liveUser.classId !== undefined) directoryDoc.classId = liveUser.classId;
  if (liveUser.className !== undefined) directoryDoc.className = liveUser.className;
  if (liveUser.subject !== undefined) directoryDoc.subject = liveUser.subject;
  if (isStudent) {
    directoryDoc.interestsAndClubs = overrides.interestsAndClubs ?? liveUser.interestsAndClubs ?? '';
    directoryDoc.preparingSubjects = overrides.preparingSubjects ?? liveUser.preparingSubjects ?? '';
    directoryDoc.targetUniversity = overrides.targetUniversity ?? liveUser.targetUniversity ?? '';
    directoryDoc.careerInterests = overrides.careerInterests ?? liveUser.careerInterests ?? '';
  }
  return directoryDoc;
}

export async function saveOwnProfilePhoto(params: {
  currentProfile: UserAccount;
  imageBlob: Blob;
  onProgress?: (percent: number) => void;
}): Promise<UserAccount> {
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== params.currentProfile.uid) {
    throw new Error('Faqat tizimga kirgan foydalanuvchi o‘z profil rasmini saqlashi mumkin.');
  }

  const uid = currentUser.uid;
  const userRef = doc(db, 'users', uid);

  let liveUser: UserAccount;
  try {
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      throw new Error('Foydalanuvchi profili bazada topilmadi.');
    }
    liveUser = userSnap.data() as UserAccount;
  } catch (error) {
    if (error instanceof Error && !('code' in error)) throw error;
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  if (liveUser.status !== 'approved') {
    throw new Error('Faqat tasdiqlangan hisoblar profil rasmini yangilay oladi.');
  }

  const previousPhotoUrl = liveUser.photoUrl || '';
  const downloadUrl = await uploadProfilePhotoToStorage(uid, params.imageBlob, params.onProgress);

  const phone = clampStr(liveUser.phone || '', FIELD_LIMITS.phoneMax);
  const telegram = normalizeTelegramHandle(liveUser.telegram || '');
  const bio = clampStr(liveUser.bio || '', FIELD_LIMITS.bioMax);
  const phoneVisibility: ContactVisibility = liveUser.phoneVisibility || 'staff_only';
  const telegramVisibility: ContactVisibility =
    liveUser.telegramVisibility || (liveUser.role === 'teacher' ? 'public' : 'staff_only');

  try {
    const batch = writeBatch(db);
    batch.update(userRef, {
      photoUrl: downloadUrl,
      updatedAt: serverTimestamp(),
    });

    batch.set(
      doc(db, 'user_profiles', uid),
      buildUserProfileDirectoryDoc(liveUser, {
        photoUrl: downloadUrl,
        phone,
        telegram,
        bio,
        phoneVisibility,
        telegramVisibility,
      })
    );

    if (liveUser.role === 'teacher') {
      const teacherPubRef = doc(db, 'teachers_public', uid);
      const teacherPubSnap = await getDoc(teacherPubRef);
      if (teacherPubSnap.exists()) {
        batch.update(teacherPubRef, {
          photoUrl: downloadUrl,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();

    await deleteOwnedStoragePhotoQuietly(uid, previousPhotoUrl, downloadUrl);

    await writeAuditLog({
      actorId: uid,
      actorName: `${liveUser.firstName} ${liveUser.lastName}`,
      actorRole: liveUser.role,
      action: 'Profil rasmi yangilandi',
      entityType: 'profile',
      entityId: uid,
      classId: liveUser.classId,
      details: `${liveUser.firstName} ${liveUser.lastName} profil rasmini yangiladi.`,
    });

    const refreshedSnap = await getDoc(userRef);
    return refreshedSnap.data() as UserAccount;
  } catch (error) {
    await deleteOwnedStoragePhotoQuietly(uid, downloadUrl, previousPhotoUrl);
    if (error instanceof Error && error.message.startsWith('{')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function removeOwnProfilePhoto(currentProfile: UserAccount): Promise<UserAccount> {
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== currentProfile.uid) {
    throw new Error('Faqat profil egasi o‘z rasmini o‘chirishi mumkin.');
  }

  const uid = currentUser.uid;
  const userRef = doc(db, 'users', uid);

  let liveUser: UserAccount;
  try {
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      throw new Error('Foydalanuvchi profili bazada topilmadi.');
    }
    liveUser = userSnap.data() as UserAccount;
  } catch (error) {
    if (error instanceof Error && !('code' in error)) throw error;
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  if (liveUser.status !== 'approved') {
    throw new Error('Faqat tasdiqlangan hisoblar profil rasmini o‘chira oladi.');
  }

  const previousPhotoUrl = liveUser.photoUrl || '';
  const phone = clampStr(liveUser.phone || '', FIELD_LIMITS.phoneMax);
  const telegram = normalizeTelegramHandle(liveUser.telegram || '');
  const bio = clampStr(liveUser.bio || '', FIELD_LIMITS.bioMax);
  const phoneVisibility: ContactVisibility = liveUser.phoneVisibility || 'staff_only';
  const telegramVisibility: ContactVisibility =
    liveUser.telegramVisibility || (liveUser.role === 'teacher' ? 'public' : 'staff_only');

  try {
    const batch = writeBatch(db);
    batch.update(userRef, {
      photoUrl: '',
      updatedAt: serverTimestamp(),
    });
    batch.set(
      doc(db, 'user_profiles', uid),
      buildUserProfileDirectoryDoc(liveUser, {
        photoUrl: '',
        phone,
        telegram,
        bio,
        phoneVisibility,
        telegramVisibility,
      })
    );
    if (liveUser.role === 'teacher') {
      const teacherPubRef = doc(db, 'teachers_public', uid);
      const teacherPubSnap = await getDoc(teacherPubRef);
      if (teacherPubSnap.exists()) {
        batch.update(teacherPubRef, {
          photoUrl: '',
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();

    await deleteOwnedStoragePhotoQuietly(uid, previousPhotoUrl, '');

    await writeAuditLog({
      actorId: uid,
      actorName: `${liveUser.firstName} ${liveUser.lastName}`,
      actorRole: liveUser.role,
      action: 'Profil rasmi o‘chirildi',
      entityType: 'profile',
      entityId: uid,
      classId: liveUser.classId,
      details: `${liveUser.firstName} ${liveUser.lastName} profil rasmini o‘chirdi.`,
    });

    const refreshedSnap = await getDoc(userRef);
    return refreshedSnap.data() as UserAccount;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('{')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function updateOwnProfile(params: {
  currentProfile: UserAccount;
  phone: string;
  telegram: string;
  bio: string;
  phoneVisibility: ContactVisibility;
  telegramVisibility: ContactVisibility;
  photoUrl?: string;
  interestsAndClubs?: string;
  preparingSubjects?: string;
  targetUniversity?: string;
  careerInterests?: string;
}): Promise<UserAccount> {
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== params.currentProfile.uid) {
    throw new Error('Faqat profil egasi o‘z ma’lumotlarini tahrirlashi mumkin.');
  }

  const uid = currentUser.uid;
  const userRef = doc(db, 'users', uid);

  let liveUser: UserAccount;
  try {
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      throw new Error('Foydalanuvchi profili bazada topilmadi.');
    }
    liveUser = userSnap.data() as UserAccount;
  } catch (error) {
    if (error instanceof Error && !('code' in error)) throw error;
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  if (liveUser.status !== 'approved') {
    throw new Error('Faqat tasdiqlangan hisoblar profilini tahrirlay oladi.');
  }

  const previousPhotoUrl = liveUser.photoUrl || '';
  const phone = clampStr(params.phone, FIELD_LIMITS.phoneMax);
  const telegram = normalizeTelegramHandle(params.telegram);
  const bio = clampStr(params.bio, FIELD_LIMITS.bioMax);
  const photoUrl = clampStr(params.photoUrl ?? previousPhotoUrl, FIELD_LIMITS.photoUrlMax);
  const phoneVisibility: ContactVisibility = params.phoneVisibility || 'staff_only';
  const telegramVisibility: ContactVisibility =
    params.telegramVisibility || (liveUser.role === 'teacher' ? 'public' : 'staff_only');

  const isStudent = liveUser.role === 'student';
  const interestsAndClubs = isStudent
    ? clampStr(params.interestsAndClubs || '', FIELD_LIMITS.interestsMax)
    : undefined;
  const preparingSubjects = isStudent
    ? clampStr(params.preparingSubjects || '', FIELD_LIMITS.preparingSubjectsMax)
    : undefined;
  const targetUniversity = isStudent
    ? clampStr(params.targetUniversity || '', FIELD_LIMITS.targetUniversityMax)
    : undefined;
  const careerInterests = isStudent
    ? clampStr(params.careerInterests || '', FIELD_LIMITS.careerInterestsMax)
    : undefined;

  try {
    const batch = writeBatch(db);

    const userPatch: Record<string, unknown> = {
      photoUrl,
      phone,
      telegram,
      bio,
      phoneVisibility,
      telegramVisibility,
      updatedAt: serverTimestamp(),
    };
    if (isStudent) {
      userPatch.interestsAndClubs = interestsAndClubs;
      userPatch.preparingSubjects = preparingSubjects;
      userPatch.targetUniversity = targetUniversity;
      userPatch.careerInterests = careerInterests;
    }
    batch.update(userRef, userPatch);

    batch.set(
      doc(db, 'user_profiles', uid),
      buildUserProfileDirectoryDoc(liveUser, {
        photoUrl,
        phone,
        telegram,
        bio,
        phoneVisibility,
        telegramVisibility,
        interestsAndClubs,
        preparingSubjects,
        targetUniversity,
        careerInterests,
      })
    );

    const staffContactDoc: Record<string, unknown> = {
      uid,
      phone: phoneVisibility === 'private' ? '' : phone,
      telegram: telegramVisibility === 'private' ? '' : telegram,
      phoneVisibility,
      telegramVisibility,
      updatedAt: serverTimestamp(),
    };
    batch.set(doc(db, 'staff_contacts', uid), staffContactDoc);

    if (liveUser.role === 'teacher') {
      const teacherPubRef = doc(db, 'teachers_public', uid);
      const teacherPubSnap = await getDoc(teacherPubRef);
      if (teacherPubSnap.exists()) {
        batch.update(teacherPubRef, {
          telegram: telegramVisibility === 'public' ? telegram : '',
          photoUrl,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();

    if (previousPhotoUrl && previousPhotoUrl !== photoUrl) {
      await deleteOwnedStoragePhotoQuietly(uid, previousPhotoUrl, photoUrl);
    }

    await writeAuditLog({
      actorId: uid,
      actorName: `${liveUser.firstName} ${liveUser.lastName}`,
      actorRole: liveUser.role,
      action: 'Profil ma’lumotlari yangilandi',
      entityType: 'profile',
      entityId: uid,
      classId: liveUser.classId,
      details: `${liveUser.firstName} ${liveUser.lastName} o‘z profil ma’lumotlari va maxfiylik sozlamalarini yangiladi.`,
    });

    const refreshedSnap = await getDoc(userRef);
    return refreshedSnap.data() as UserAccount;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('{')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function fetchViewableUserProfile(params: {
  viewerUid: string;
  viewerRole: UserRole;
  targetUid: string;
  fallback?: Partial<UserAccount>;
}): Promise<ViewableUserProfile> {
  const isOwnProfile = params.viewerUid === params.targetUid;
  const isStaffViewer =
    params.viewerRole === 'admin' ||
    params.viewerRole === 'teacher' ||
    params.viewerRole === 'inspector';

  let dirData: UserProfileDirectory | null = null;
  let staffData: StaffContact | null = null;
  let ownerUserData: UserAccount | null = null;

  try {
    const dirSnap = await getDoc(doc(db, 'user_profiles', params.targetUid));
    if (dirSnap.exists()) {
      dirData = dirSnap.data() as UserProfileDirectory;
    }
  } catch {
    // Fallback to known directory fields if profile directory doc does not exist yet
  }

  if (isOwnProfile || params.viewerRole === 'admin') {
    try {
      const userSnap = await getDoc(doc(db, 'users', params.targetUid));
      if (userSnap.exists()) {
        ownerUserData = userSnap.data() as UserAccount;
      }
    } catch {
      // Target student roster entry might not have a registered user account yet
    }
  } else if (isStaffViewer) {
    try {
      const staffSnap = await getDoc(doc(db, 'staff_contacts', params.targetUid));
      if (staffSnap.exists()) {
        staffData = staffSnap.data() as StaffContact;
      }
    } catch {
      // No staff contact record yet
    }
  }

  const fb = params.fallback || {};
  const role: UserRole = ownerUserData?.role || dirData?.role || fb.role || 'student';
  const firstName = ownerUserData?.firstName || dirData?.firstName || fb.firstName || 'Foydalanuvchi';
  const lastName = ownerUserData?.lastName || dirData?.lastName || fb.lastName || '';
  const classId = ownerUserData?.classId ?? dirData?.classId ?? fb.classId;
  const className = ownerUserData?.className ?? dirData?.className ?? fb.className;
  const subject = ownerUserData?.subject ?? dirData?.subject ?? fb.subject;
  const photoUrl = ownerUserData?.photoUrl || dirData?.photoUrl || fb.photoUrl || '';
  const bio = ownerUserData?.bio ?? dirData?.bio ?? fb.bio ?? '';

  const phoneVisibility: ContactVisibility =
    ownerUserData?.phoneVisibility ||
    staffData?.phoneVisibility ||
    dirData?.phoneVisibility ||
    fb.phoneVisibility ||
    'staff_only';

  const telegramVisibility: ContactVisibility =
    ownerUserData?.telegramVisibility ||
    staffData?.telegramVisibility ||
    dirData?.telegramVisibility ||
    fb.telegramVisibility ||
    (role === 'teacher' ? 'public' : 'staff_only');

  let visiblePhone = '';
  let phoneHiddenReason: string | undefined;

  if (isOwnProfile || params.viewerRole === 'admin') {
    visiblePhone = ownerUserData?.phone || dirData?.publicPhone || staffData?.phone || fb.phone || '';
  } else if (phoneVisibility === 'public') {
    visiblePhone = dirData?.publicPhone || staffData?.phone || fb.phone || '';
  } else if (phoneVisibility === 'staff_only') {
    if (isStaffViewer) {
      visiblePhone = staffData?.phone || '';
    } else {
      phoneHiddenReason = 'Faqat o‘qituvchi va administratorlarga ko‘rinadi';
    }
  } else {
    phoneHiddenReason = 'Foydalanuvchi tomonidan yashirilgan';
  }

  let visibleTelegram = '';
  let telegramHiddenReason: string | undefined;

  if (isOwnProfile || params.viewerRole === 'admin') {
    visibleTelegram =
      ownerUserData?.telegram || dirData?.publicTelegram || staffData?.telegram || fb.telegram || '';
  } else if (telegramVisibility === 'public') {
    visibleTelegram = dirData?.publicTelegram || staffData?.telegram || fb.telegram || '';
  } else if (telegramVisibility === 'staff_only') {
    if (isStaffViewer) {
      visibleTelegram = staffData?.telegram || '';
    } else {
      telegramHiddenReason = 'Faqat o‘qituvchi va administratorlarga ko‘rinadi';
    }
  } else {
    telegramHiddenReason = 'Foydalanuvchi tomonidan yashirilgan';
  }

  const isStudent = role === 'student';

  return {
    uid: params.targetUid,
    firstName,
    lastName,
    role,
    login: isOwnProfile || params.viewerRole === 'admin' ? ownerUserData?.login || fb.login : undefined,
    email: isOwnProfile || params.viewerRole === 'admin' ? ownerUserData?.email || fb.email : undefined,
    classId,
    className,
    subject,
    photoUrl,
    bio,
    phone: visiblePhone,
    telegram: visibleTelegram,
    phoneVisibility,
    telegramVisibility,
    phoneHiddenReason,
    telegramHiddenReason,
    interestsAndClubs: isStudent
      ? ownerUserData?.interestsAndClubs ?? dirData?.interestsAndClubs ?? fb.interestsAndClubs ?? ''
      : undefined,
    preparingSubjects: isStudent
      ? ownerUserData?.preparingSubjects ?? dirData?.preparingSubjects ?? fb.preparingSubjects ?? ''
      : undefined,
    targetUniversity: isStudent
      ? ownerUserData?.targetUniversity ?? dirData?.targetUniversity ?? fb.targetUniversity ?? ''
      : undefined,
    careerInterests: isStudent
      ? ownerUserData?.careerInterests ?? dirData?.careerInterests ?? fb.careerInterests ?? ''
      : undefined,
    isOwnProfile,
  };
}

export async function ensureStandardClassesSeeded(
  admin: UserAccount
): Promise<{ seeded: boolean; count: number }> {
  try {
    const settingsRef = doc(db, 'school_settings', 'main');
    const settingsSnap = await getDoc(settingsRef);
    const settingsData = settingsSnap.exists() ? (settingsSnap.data() as SchoolSettings) : null;
    const seededList = settingsData?.seededClasses || [];
    if (seededList.includes(STANDARD_CLASSES_SEED_KEY)) {
      return { seeded: false, count: 0 };
    }

    const classesSnap = await getDocs(collection(db, 'classes'));
    const existingClasses = classesSnap.docs.map((d) => d.data() as SchoolClass);
    const existingNames = new Set(existingClasses.map((c) => c.name.trim().toLowerCase()));
    const existingIds = new Set(existingClasses.map((c) => c.id));

    const batch = writeBatch(db);
    let createdCount = 0;

    for (const spec of STANDARD_PUBLIC_CLASSES) {
      if (existingNames.has(spec.name.trim().toLowerCase()) || existingIds.has(spec.id)) {
        continue;
      }
      batch.set(doc(db, 'classes', spec.id), {
        id: spec.id,
        name: spec.name,
        gradeLevel: spec.gradeLevel,
        academicYear: settingsData?.academicYear || '2026-2027',
        room: '',
        homeroomTeacherId: '',
        homeroomTeacherName: '',
        teacherIds: [],
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'public_classes', spec.id), {
        id: spec.id,
        name: spec.name,
        gradeLevel: spec.gradeLevel,
        isActive: true,
      });
      createdCount += 1;
    }

    const nextSeeded = Array.from(new Set([...seededList, STANDARD_CLASSES_SEED_KEY])).slice(0, 50);
    batch.set(
      settingsRef,
      {
        id: 'main',
        schoolName:
          settingsData?.schoolName ||
          '131-IDUM (Ixtisoslashtirilgan davlat umumta’lim maktabi)',
        academicYear: settingsData?.academicYear || '2026-2027',
        redFlagThreshold: settingsData?.redFlagThreshold ?? 3,
        zeroStreakThreshold: settingsData?.zeroStreakThreshold ?? 3,
        seededClasses: nextSeeded,
        updatedBy: admin.uid,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    await batch.commit();

    if (createdCount > 0) {
      await writeAuditLog({
        actorId: admin.uid,
        actorName: `${admin.firstName} ${admin.lastName}`,
        actorRole: 'admin',
        action: '5–11-sinflar ro‘yxati yaratildi',
        entityType: 'class',
        entityId: STANDARD_CLASSES_SEED_KEY,
        details: `5-A dan 11-V gacha ${createdCount} ta standart sinf tizimga qo‘shildi.`,
      });
    }

    return { seeded: createdCount > 0, count: createdCount };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'classes');
  }
}

export async function submitPasswordResetRequest(params: {
  role: UserRole;
  identifier: string;
  contactPhone?: string;
  method: PasswordResetMethod;
}): Promise<{ id: string; emailResetSent: boolean }> {
  const identifier = clampStr(params.identifier, 160);
  if (identifier.length < 2) {
    throw new Error('Login, email yoki telefon raqamingizni kamida 2 ta belgi bilan kiriting.');
  }
  const contactPhone = clampStr(params.contactPhone || '', 30);

  let emailResetSent = false;
  if (
    params.method === 'sms' &&
    identifier.includes('@') &&
    !identifier.toLowerCase().endsWith('@131idum.uz')
  ) {
    try {
      await sendPasswordResetEmail(auth, identifier.trim().toLowerCase());
      emailResetSent = true;
    } catch {
      emailResetSent = false;
    }
  }

  const id = newId('password_reset_requests');
  const payload: Record<string, unknown> = {
    id,
    role: params.role,
    identifier,
    method: params.method,
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (contactPhone) {
    payload.contactPhone = contactPhone;
  }

  try {
    await setDoc(doc(db, 'password_reset_requests', id), payload);
    return { id, emailResetSent };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `password_reset_requests/${id}`);
  }
}

export async function resolvePasswordResetRequestByAdmin(params: {
  admin: UserAccount;
  request: PasswordResetRequest;
  status: Exclude<PasswordResetStatus, 'pending'>;
  resolutionNote: string;
  sendEmailReset?: boolean;
}): Promise<{ emailResetSent: boolean }> {
  let emailResetSent = false;
  if (
    params.sendEmailReset &&
    params.request.identifier.includes('@') &&
    !params.request.identifier.toLowerCase().endsWith('@131idum.uz')
  ) {
    try {
      await sendPasswordResetEmail(auth, params.request.identifier.trim().toLowerCase());
      emailResetSent = true;
    } catch {
      emailResetSent = false;
    }
  }

  const note = clampStr(
    params.resolutionNote ||
      (params.status === 'resolved'
        ? 'Administrator tomonidan ko‘rib chiqildi va tiklash bo‘yicha ko‘rsatma berildi.'
        : 'So‘rov ma’lumotlari tasdiqlanmadi.'),
    400
  );

  try {
    await updateDoc(doc(db, 'password_reset_requests', params.request.id), {
      status: params.status,
      resolutionNote: note,
      resolvedBy: params.admin.uid,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: `${params.admin.firstName} ${params.admin.lastName}`,
      actorRole: 'admin',
      action:
        params.status === 'resolved'
          ? 'Parol tiklash so‘rovi hal qilindi'
          : 'Parol tiklash so‘rovi rad etildi',
      entityType: 'user',
      entityId: params.request.id,
      details: `${params.request.role} (${params.request.identifier}): ${note}`,
    });
    return { emailResetSent };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `password_reset_requests/${params.request.id}`
    );
  }
}

// ==========================================
// PART 2: PARENT PORTAL, E-LIBRARY, CLUBS, TRUST BOX & IDUM COIN REWARDS
// ==========================================

export async function registerParentWithPassword(params: {
  firstName: string;
  lastName: string;
  childClassId: string;
  childClassName: string;
  childStudentName: string;
  phone?: string;
  login: string;
  password: string;
}): Promise<UserAccount> {
  const email = normalizeLoginToEmail(params.login);
  const credential = await createUserWithEmailAndPassword(auth, email, params.password);
  return createPendingParentDocs(credential.user, {
    firstName: params.firstName,
    lastName: params.lastName,
    childClassId: params.childClassId,
    childClassName: params.childClassName,
    childStudentName: params.childStudentName,
    phone: params.phone,
    login: params.login.trim().toLowerCase(),
    email,
  });
}

export async function createPendingParentDocs(
  firebaseUser: User,
  params: {
    firstName: string;
    lastName: string;
    childClassId: string;
    childClassName: string;
    childStudentName: string;
    phone?: string;
    login: string;
    email: string;
  }
): Promise<UserAccount> {
  const firstName = clampStr(params.firstName, FIELD_LIMITS.nameMax);
  const lastName = clampStr(params.lastName, FIELD_LIMITS.nameMax);
  const login = clampStr(params.login, FIELD_LIMITS.loginMax);
  const email = clampStr(params.email.toLowerCase(), FIELD_LIMITS.loginMax);
  const childClassName = clampStr(params.childClassName, FIELD_LIMITS.classNameMax);
  const childStudentName = clampStr(params.childStudentName, 160);
  const phone = clampStr(params.phone || '', FIELD_LIMITS.phoneMax);

  if (childStudentName.length < 2) {
    throw new Error('Farzandingizning ism-familiyasini to‘liq kiriting.');
  }

  const notifId = newId('notifications');
  const auditId = newId('audit_logs');

  try {
    const batch = writeBatch(db);
    const userPayload: Record<string, unknown> = {
      uid: firebaseUser.uid,
      firstName,
      lastName,
      login,
      email,
      role: 'parent',
      status: 'pending',
      childClassId: params.childClassId,
      childClassName,
      childStudentName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (phone) {
      userPayload.phone = phone;
    }

    batch.set(doc(db, 'users', firebaseUser.uid), userPayload);
    batch.set(doc(db, 'notifications', notifId), {
      id: notifId,
      recipientRole: 'admin',
      recipientId: 'admin',
      type: 'parent_pending',
      title: 'Yangi ota-ona tasdiq kutmoqda',
      message: `${firstName} ${lastName} farzandi ${childStudentName} (${childClassName}) bo‘yicha ro‘yxatdan o‘tdi.`,
      classId: params.childClassId,
      className: childClassName,
      isRead: false,
      createdBy: firebaseUser.uid,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'audit_logs', auditId), {
      id: auditId,
      actorId: firebaseUser.uid,
      actorName: `${firstName} ${lastName}`,
      actorRole: 'parent',
      action: 'Ota-ona ro‘yxatdan o‘tdi',
      entityType: 'user',
      entityId: firebaseUser.uid,
      classId: params.childClassId,
      details: `${firstName} ${lastName} (${childClassName} — ${childStudentName}) tasdiqlash uchun so‘rov yubordi.`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
    return snap.data() as UserAccount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${firebaseUser.uid}`);
  }
}

export async function approveOrRejectParentByAdmin(params: {
  admin: UserAccount;
  parentUser: UserAccount;
  decision: 'approved' | 'rejected';
  linkedStudent?: StudentRoster | null;
  rejectionReason?: string;
}): Promise<void> {
  if (params.decision === 'approved' && !params.linkedStudent) {
    throw new Error('Ota-onani tasdiqlash uchun farzand (o‘quvchi)ni ro‘yxatdan biriktiring.');
  }

  try {
    const batch = writeBatch(db);
    const userRef = doc(db, 'users', params.parentUser.uid);

    if (params.decision === 'approved' && params.linkedStudent) {
      const childFullName = `${params.linkedStudent.firstName} ${params.linkedStudent.lastName}`.trim();
      batch.update(userRef, {
        status: 'approved',
        childStudentId: params.linkedStudent.uid,
        childStudentName: clampStr(childFullName, 160),
        childClassId: params.linkedStudent.classId,
        childClassName: clampStr(params.linkedStudent.className, FIELD_LIMITS.classNameMax),
        rejectionReason: '',
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'user_profiles', params.parentUser.uid), {
        uid: params.parentUser.uid,
        firstName: params.parentUser.firstName,
        lastName: params.parentUser.lastName,
        role: 'parent',
        photoUrl: params.parentUser.photoUrl || '',
        bio: params.parentUser.bio || '',
        phoneVisibility: params.parentUser.phoneVisibility || 'staff_only',
        telegramVisibility: params.parentUser.telegramVisibility || 'staff_only',
        isActive: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(userRef, {
        status: 'rejected',
        rejectionReason: clampStr(
          params.rejectionReason || 'Ota-ona arizasi administrator tomonidan rad etildi.',
          300
        ),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: `${params.admin.firstName} ${params.admin.lastName}`,
      actorRole: 'admin',
      action:
        params.decision === 'approved'
          ? 'Ota-ona hisobi tasdiqlandi va o‘quvchiga biriktirildi'
          : 'Ota-ona arizasi rad etildi',
      entityType: 'user',
      entityId: params.parentUser.uid,
      studentId: params.linkedStudent?.uid,
      classId: params.linkedStudent?.classId || params.parentUser.childClassId,
      details:
        params.decision === 'approved' && params.linkedStudent
          ? `${params.parentUser.firstName} ${params.parentUser.lastName} -> ${params.linkedStudent.firstName} ${params.linkedStudent.lastName} (${params.linkedStudent.className})`
          : `${params.parentUser.firstName} ${params.parentUser.lastName} arizasi rad etildi.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${params.parentUser.uid}`);
  }
}

export async function submitParentExcuseRequest(params: {
  parent: UserAccount;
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
}): Promise<string> {
  const id = newId('parent_excuse_requests');
  const reasonText = clampStr(params.reasonText, 800);
  if (reasonText.length < 3) {
    throw new Error('Sabab matnini batafsilroq kiriting.');
  }
  const dateFrom = params.dateFrom.trim();
  const dateTo = params.dateTo.trim() || dateFrom;
  if (dateTo < dateFrom) {
    throw new Error('Tugash sanasi boshlanish sanasidan oldin bo‘lishi mumkin emas.');
  }

  const payload: Record<string, unknown> = {
    id,
    parentId: params.parent.uid,
    parentName: clampStr(`${params.parent.firstName} ${params.parent.lastName}`, 160),
    studentId: params.studentId,
    studentName: clampStr(params.studentName, 160),
    classId: params.classId,
    className: clampStr(params.className, FIELD_LIMITS.classNameMax),
    dateFrom,
    dateTo,
    reasonCategory: clampStr(params.reasonCategory, 100),
    reasonText,
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (params.homeroomTeacherId) {
    payload.homeroomTeacherId = params.homeroomTeacherId;
  }
  const attachmentNote = clampStr(params.attachmentNote || '', 300);
  if (attachmentNote) {
    payload.attachmentNote = attachmentNote;
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'parent_excuse_requests', id), payload);

    if (params.homeroomTeacherId) {
      const notifId = newId('notifications');
      batch.set(doc(db, 'notifications', notifId), {
        id: notifId,
        recipientRole: 'homeroom_teacher',
        recipientId: params.homeroomTeacherId,
        type: 'excuse_submitted',
        title: 'Ota-onadan yangi ma’lumotnoma (ariza)',
        message: `${params.parent.firstName} ${params.parent.lastName} (${params.studentName}, ${params.className}) ${dateFrom}–${dateTo} sanalar uchun sababli ariza yubordi.`,
        studentId: params.studentId,
        studentName: clampStr(params.studentName, 160),
        classId: params.classId,
        className: clampStr(params.className, FIELD_LIMITS.classNameMax),
        isRead: false,
        createdBy: params.parent.uid,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();

    await writeAuditLog({
      actorId: params.parent.uid,
      actorName: `${params.parent.firstName} ${params.parent.lastName}`,
      actorRole: 'parent',
      action: 'Dars qoldirish ma’lumotnomasi yuborildi',
      entityType: 'excuse',
      entityId: id,
      studentId: params.studentId,
      classId: params.classId,
      details: `${params.studentName} (${dateFrom}..${dateTo}): ${params.reasonCategory}`,
    });

    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `parent_excuse_requests/${id}`);
  }
}

function enumerateDateRange(dateFrom: string, dateTo: string, maxDays = 7): string[] {
  const dates: string[] = [];
  const start = new Date(`${dateFrom}T00:00:00Z`);
  const end = new Date(`${dateTo}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return [dateFrom];
  }
  const cur = new Date(start);
  while (cur <= end && dates.length < maxDays) {
    dates.push(cur.toISOString().slice(0, 10));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return dates.length ? dates : [dateFrom];
}

export async function resolveParentExcuseRequest(params: {
  reviewer: UserAccount;
  request: ParentExcuseRequest;
  decision: Exclude<ExcuseRequestStatus, 'pending'>;
  teacherNote?: string;
  markAttendanceExcused?: boolean;
}): Promise<void> {
  const note = clampStr(
    params.teacherNote ||
      (params.decision === 'approved'
        ? 'Ma’lumotnoma qabul qilindi, dars qoldirishi sababli deb belgilandi.'
        : 'Ma’lumotnoma tasdiqlanmadi.'),
    400
  );

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'parent_excuse_requests', params.request.id), {
      status: params.decision,
      teacherNote: note,
      reviewedBy: params.reviewer.uid,
      reviewedByName: clampStr(`${params.reviewer.firstName} ${params.reviewer.lastName}`, 160),
      updatedAt: serverTimestamp(),
    });

    const notifId = newId('notifications');
    batch.set(doc(db, 'notifications', notifId), {
      id: notifId,
      recipientRole: 'parent',
      recipientId: params.request.parentId,
      type: 'excuse_resolved',
      title:
        params.decision === 'approved'
          ? 'Ma’lumotnoma tasdiqlandi'
          : 'Ma’lumotnoma rad etildi',
      message: `${params.request.studentName} (${params.request.dateFrom}–${params.request.dateTo}) bo‘yicha arizangiz: ${note}`,
      studentId: params.request.studentId,
      studentName: params.request.studentName,
      classId: params.request.classId,
      className: params.request.className,
      isRead: false,
      createdBy: params.reviewer.uid,
      createdAt: serverTimestamp(),
    });

    if (params.decision === 'approved' && params.markAttendanceExcused !== false) {
      const days = enumerateDateRange(params.request.dateFrom, params.request.dateTo, 7);
      for (const dateStr of days) {
        const attId = `${dateStr}_${params.request.studentId}`;
        const attRef = doc(db, 'attendance', attId);
        const existingSnap = await getDoc(attRef);
        const homeroomId =
          params.reviewer.role === 'teacher'
            ? params.reviewer.uid
            : params.request.homeroomTeacherId || '';
        if (existingSnap.exists()) {
          batch.update(attRef, {
            status: 'excused',
            note: clampStr(`Ota-ona ma’lumotnomasi: ${params.request.reasonCategory}`, 300),
            recordedBy: params.reviewer.uid,
            recordedByName: clampStr(`${params.reviewer.firstName} ${params.reviewer.lastName}`, 160),
            homeroomTeacherId: homeroomId,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(attRef, {
            id: attId,
            studentId: params.request.studentId,
            studentName: params.request.studentName,
            classId: params.request.classId,
            className: params.request.className,
            date: dateStr,
            status: 'excused',
            note: clampStr(`Ota-ona ma’lumotnomasi: ${params.request.reasonCategory}`, 300),
            recordedBy: params.reviewer.uid,
            recordedByName: clampStr(`${params.reviewer.firstName} ${params.reviewer.lastName}`, 160),
            homeroomTeacherId: homeroomId,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    await batch.commit();

    await writeAuditLog({
      actorId: params.reviewer.uid,
      actorName: `${params.reviewer.firstName} ${params.reviewer.lastName}`,
      actorRole: params.reviewer.role,
      action:
        params.decision === 'approved'
          ? 'Ota-ona ma’lumotnomasi tasdiqlandi'
          : 'Ota-ona ma’lumotnomasi rad etildi',
      entityType: 'excuse',
      entityId: params.request.id,
      studentId: params.request.studentId,
      classId: params.request.classId,
      details: `${params.request.studentName}: ${note}`,
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `parent_excuse_requests/${params.request.id}`
    );
  }
}

export async function recordLibraryBookRead(params: {
  student: UserAccount;
  book: LibraryBook;
  quizScore?: number;
}): Promise<boolean> {
  const readId = `${params.book.id}_${params.student.uid}`;
  const ref = doc(db, 'library_reads', readId);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return false;
    }
    const payload: Omit<LibraryReadRecord, 'createdAt'> & { createdAt: unknown } = {
      id: readId,
      bookId: params.book.id,
      bookTitle: clampStr(params.book.title, 200),
      studentId: params.student.uid,
      studentName: clampStr(`${params.student.firstName} ${params.student.lastName}`, 160),
      ...(typeof params.quizScore === 'number'
        ? { quizScore: Math.max(0, Math.min(3, Math.round(params.quizScore))) }
        : {}),
      createdAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `library_reads/${readId}`);
  }
}

export async function reserveLibraryBookByStudent(params: {
  student: UserAccount;
  book: LibraryBook;
}): Promise<void> {
  const classId = params.student.classId || '';
  const className = params.student.className || '';
  if (!classId || !className) {
    throw new Error('Kitob band qilish uchun sinfingiz biriktirilgan bo‘lishi zarur.');
  }
  const resId = `${params.book.id}_${params.student.uid}`;
  const resRef = doc(db, 'library_reservations', resId);
  const bookRef = doc(db, 'library_books', params.book.id);
  const studentName = clampStr(`${params.student.firstName} ${params.student.lastName}`, 160);

  try {
    await runTransaction(db, async (tx) => {
      const bookSnap = await tx.get(bookRef);
      const resSnap = await tx.get(resRef);

      if (resSnap.exists() && resSnap.data().status === 'reserved') {
        throw new Error('Siz ushbu kitobni allaqachon band qilgansiz.');
      }

      if (bookSnap.exists()) {
        const bookData = bookSnap.data() as LibraryBook;
        const totalCopies =
          typeof bookData.totalCopies === 'number' ? Math.max(0, bookData.totalCopies) : 5;
        const reservedCount =
          typeof bookData.reservedCount === 'number' ? Math.max(0, bookData.reservedCount) : 0;
        if (reservedCount >= totalCopies) {
          throw new Error('Kechirasiz, maktab kutubxonasida bo‘sh nusxa qolmagan.');
        }
        tx.update(bookRef, {
          reservedCount: reservedCount + 1,
          updatedAt: serverTimestamp(),
        });
      }

      if (resSnap.exists()) {
        tx.update(resRef, {
          status: 'reserved',
          updatedAt: serverTimestamp(),
        });
      } else {
        const payload: Omit<LibraryReservation, 'createdAt' | 'updatedAt'> & {
          createdAt: unknown;
          updatedAt: unknown;
        } = {
          id: resId,
          bookId: params.book.id,
          bookTitle: clampStr(params.book.title, 200),
          studentId: params.student.uid,
          studentName,
          classId,
          className: clampStr(className, FIELD_LIMITS.classNameMax),
          status: 'reserved',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        tx.set(resRef, payload);
      }
    });

    await writeAuditLog({
      actorId: params.student.uid,
      actorName: studentName,
      actorRole: 'student',
      action: 'Maktab kutubxonasidan kitob band qilindi',
      entityType: 'library',
      entityId: resId,
      studentId: params.student.uid,
      classId,
      details: `${studentName} (${className}) «${params.book.title}» kitobini bron qildi.`,
    });
  } catch (error) {
    if (error instanceof Error && !('code' in error)) throw error;
    handleFirestoreError(error, OperationType.WRITE, `library_reservations/${resId}`);
  }
}

export async function cancelLibraryReservationByStudent(params: {
  student: UserAccount;
  bookId: string;
  bookTitle: string;
}): Promise<void> {
  const resId = `${params.bookId}_${params.student.uid}`;
  const resRef = doc(db, 'library_reservations', resId);
  const bookRef = doc(db, 'library_books', params.bookId);

  try {
    await runTransaction(db, async (tx) => {
      const bookSnap = await tx.get(bookRef);
      const resSnap = await tx.get(resRef);
      if (!resSnap.exists() || resSnap.data().status !== 'reserved') {
        throw new Error('Faol bron topilmadi.');
      }
      if (bookSnap.exists()) {
        const bookData = bookSnap.data() as LibraryBook;
        if (typeof bookData.reservedCount === 'number' && bookData.reservedCount > 0) {
          tx.update(bookRef, {
            reservedCount: bookData.reservedCount - 1,
            updatedAt: serverTimestamp(),
          });
        }
      }
      tx.update(resRef, {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
    });

    await writeAuditLog({
      actorId: params.student.uid,
      actorName: `${params.student.firstName} ${params.student.lastName}`,
      actorRole: 'student',
      action: 'Kutubxona broni bekor qilindi',
      entityType: 'library',
      entityId: resId,
      studentId: params.student.uid,
      classId: params.student.classId,
      details: `«${params.bookTitle}» kitobi broni bekor qilindi.`,
    });
  } catch (error) {
    if (error instanceof Error && !('code' in error)) throw error;
    handleFirestoreError(error, OperationType.UPDATE, `library_reservations/${resId}`);
  }
}

export async function resolveLibraryReservationByAdmin(params: {
  admin: UserAccount;
  reservation: LibraryReservation;
  nextStatus: Exclude<LibraryReservationStatus, 'reserved'>;
}): Promise<void> {
  const resRef = doc(db, 'library_reservations', params.reservation.id);
  const bookRef = doc(db, 'library_books', params.reservation.bookId);

  try {
    await runTransaction(db, async (tx) => {
      const bookSnap = await tx.get(bookRef);
      const resSnap = await tx.get(resRef);
      if (!resSnap.exists()) {
        throw new Error('Bron yozuvi topilmadi.');
      }
      const prevStatus = resSnap.data().status as LibraryReservationStatus;
      if (prevStatus === 'reserved' && bookSnap.exists()) {
        const bookData = bookSnap.data() as LibraryBook;
        if (typeof bookData.reservedCount === 'number' && bookData.reservedCount > 0) {
          tx.update(bookRef, {
            reservedCount: bookData.reservedCount - 1,
            updatedAt: serverTimestamp(),
          });
        }
      }
      tx.update(resRef, {
        status: params.nextStatus,
        updatedAt: serverTimestamp(),
      });
    });

    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: `${params.admin.firstName} ${params.admin.lastName}`,
      actorRole: 'admin',
      action:
        params.nextStatus === 'returned'
          ? 'Kutubxona kitobi qaytarildi'
          : 'Kutubxona broni admin tomonidan bekor qilindi',
      entityType: 'library',
      entityId: params.reservation.id,
      studentId: params.reservation.studentId,
      classId: params.reservation.classId,
      details: `${params.reservation.studentName} (${params.reservation.className}) — «${params.reservation.bookTitle}».`,
    });
  } catch (error) {
    if (error instanceof Error && !('code' in error)) throw error;
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `library_reservations/${params.reservation.id}`
    );
  }
}

export async function enrollInClub(params: {
  student: UserAccount;
  club: ClubItem;
}): Promise<void> {
  const classId = params.student.classId || '';
  const className = params.student.className || '';
  if (!classId || !className) {
    throw new Error('To‘garakka yozilish uchun sinf biriktirilgan bo‘lishi zarur.');
  }
  const enrollmentId = `${params.club.id}_${params.student.uid}`;
  const ref = doc(db, 'club_enrollments', enrollmentId);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      throw new Error('Siz ushbu to‘garakka allaqachon yozilgansiz.');
    }
    const payload: Omit<ClubEnrollment, 'createdAt'> & { createdAt: unknown } = {
      id: enrollmentId,
      clubId: params.club.id,
      clubName: clampStr(params.club.name, 160),
      studentId: params.student.uid,
      studentName: clampStr(`${params.student.firstName} ${params.student.lastName}`, 160),
      classId,
      className: clampStr(className, FIELD_LIMITS.classNameMax),
      createdAt: serverTimestamp(),
    };
    await setDoc(ref, payload);

    await writeAuditLog({
      actorId: params.student.uid,
      actorName: `${params.student.firstName} ${params.student.lastName}`,
      actorRole: 'student',
      action: 'To‘garakka yozildi',
      entityType: 'club',
      entityId: enrollmentId,
      studentId: params.student.uid,
      classId,
      details: `${params.student.firstName} ${params.student.lastName} "${params.club.name}" to‘garagiga yozildi.`,
    });
  } catch (error) {
    if (error instanceof Error && !('code' in error)) throw error;
    handleFirestoreError(error, OperationType.CREATE, `club_enrollments/${enrollmentId}`);
  }
}

export async function leaveClub(params: {
  student: UserAccount;
  clubId: string;
}): Promise<void> {
  const enrollmentId = `${params.clubId}_${params.student.uid}`;
  try {
    await deleteDoc(doc(db, 'club_enrollments', enrollmentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `club_enrollments/${enrollmentId}`);
  }
}

export async function submitTrustBoxMessage(params: {
  student: UserAccount;
  isAnonymous: boolean;
  recipientRole: TrustBoxRecipient;
  category: string;
  subject: string;
  message: string;
}): Promise<string> {
  const subject = clampStr(params.subject, 180);
  const message = clampStr(params.message, 2000);
  if (subject.length < 2 || message.length < 5) {
    throw new Error('Mavzu va murojaat matnini to‘liqroq yozing.');
  }

  const id = newId('trust_box_messages');
  const payload: Record<string, unknown> = {
    id,
    senderUid: params.student.uid,
    isAnonymous: params.isAnonymous,
    senderDisplayName: params.isAnonymous
      ? 'Anonim o‘quvchi'
      : clampStr(`${params.student.firstName} ${params.student.lastName}`, 160),
    recipientRole: params.recipientRole,
    category: clampStr(params.category, 100),
    subject,
    message,
    status: 'new',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (!params.isAnonymous && params.student.className) {
    payload.className = clampStr(params.student.className, FIELD_LIMITS.classNameMax);
  }

  try {
    await setDoc(doc(db, 'trust_box_messages', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `trust_box_messages/${id}`);
  }
}

export async function replyTrustBoxMessage(params: {
  staff: UserAccount;
  messageItem: TrustBoxMessage;
  status: TrustBoxStatus;
  replyText: string;
}): Promise<void> {
  const replyText = clampStr(params.replyText, 1000);
  if (!replyText) {
    throw new Error('Javob matnini kiriting.');
  }
  try {
    await updateDoc(doc(db, 'trust_box_messages', params.messageItem.id), {
      status: params.status,
      replyText,
      repliedByName: clampStr(`${params.staff.firstName} ${params.staff.lastName}`, 160),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorId: params.staff.uid,
      actorName: `${params.staff.firstName} ${params.staff.lastName}`,
      actorRole: params.staff.role,
      action: 'Ishonch qutisi murojaatiga javob berildi',
      entityType: 'trust_box',
      entityId: params.messageItem.id,
      details: `${params.messageItem.category} (${params.status}) murojaati ko‘rib chiqildi.`,
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `trust_box_messages/${params.messageItem.id}`
    );
  }
}

export const REWARD_ITEMS_SEED_KEY = 'reward_items_v1';

export async function ensureRewardItemsSeededByAdmin(
  admin: UserAccount
): Promise<{ seeded: boolean; count: number }> {
  try {
    const settingsRef = doc(db, 'school_settings', 'main');
    const settingsSnap = await getDoc(settingsRef);
    const settingsData = settingsSnap.exists() ? (settingsSnap.data() as SchoolSettings) : null;
    const seededList = settingsData?.seededClasses || [];
    if (seededList.includes(REWARD_ITEMS_SEED_KEY)) {
      return { seeded: false, count: 0 };
    }

    const existingSnap = await getDocs(collection(db, 'reward_items'));
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));
    const batch = writeBatch(db);
    let createdCount = 0;

    const defaultIconByCat: Record<RewardItem['category'], string> = {
      book: 'BookOpen',
      gift: 'Gift',
      pass: 'Ticket',
      certificate: 'Award',
    };

    for (const item of REWARD_ITEMS) {
      if (existingIds.has(item.id)) continue;
      batch.set(doc(db, 'reward_items', item.id), {
        id: item.id,
        title: clampStr(item.title, 160),
        description: clampStr(item.description, 500),
        costCoins: item.costCoins,
        stock: typeof item.stock === 'number' ? item.stock : 15,
        category: item.category,
        iconName: item.iconName || defaultIconByCat[item.category],
        isActive: true,
        createdBy: admin.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      createdCount += 1;
    }

    const nextSeeded = Array.from(new Set([...seededList, REWARD_ITEMS_SEED_KEY])).slice(0, 50);
    batch.set(
      settingsRef,
      {
        id: 'main',
        schoolName:
          settingsData?.schoolName ||
          '131-IDUM (Ixtisoslashtirilgan davlat umumta’lim maktabi)',
        academicYear: settingsData?.academicYear || '2026-2027',
        redFlagThreshold: settingsData?.redFlagThreshold ?? 3,
        zeroStreakThreshold: settingsData?.zeroStreakThreshold ?? 3,
        seededClasses: nextSeeded,
        updatedBy: admin.uid,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    await batch.commit();
    return { seeded: createdCount > 0, count: createdCount };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'reward_items');
  }
}

export async function saveRewardItemByAdmin(params: {
  admin: UserAccount;
  existingReward?: RewardItem | null;
  title: string;
  description: string;
  costCoins: number;
  stock: number;
  category: RewardItem['category'];
  iconName?: string;
  imageUrl?: string;
  isActive?: boolean;
}): Promise<string> {
  const id = params.existingReward?.id || newId('reward_items');
  const title = clampStr(params.title, 160);
  const description = clampStr(params.description, 500);
  const costCoins = Math.max(1, Math.min(100000, Math.round(Number(params.costCoins) || 0)));
  const stock = Math.max(0, Math.min(10000, Math.round(Number(params.stock) || 0)));
  const iconName = clampStr(params.iconName || 'Gift', 60);
  const imageUrl = (params.imageUrl || '').trim();
  const isActive = params.isActive ?? true;

  if (title.length < 2 || description.length < 2) {
    throw new Error('Sovg‘a nomi va tavsifini kamida 2 ta belgi bilan kiriting.');
  }
  if (imageUrl && imageUrl.length > FIELD_LIMITS.imageUrlMax) {
    throw new Error('Sovg‘a rasmi hajmi juda katta (max 300 KB). Kichikroq rasm tanlang.');
  }

  try {
    if (params.existingReward) {
      const updatePayload: Record<string, unknown> = {
        title,
        description,
        costCoins,
        stock,
        category: params.category,
        iconName,
        imageUrl: imageUrl || '',
        isActive,
        updatedAt: serverTimestamp(),
      };
      await updateDoc(doc(db, 'reward_items', id), updatePayload);
    } else {
      const createPayload: Record<string, unknown> = {
        id,
        title,
        description,
        costCoins,
        stock,
        category: params.category,
        iconName,
        isActive,
        createdBy: params.admin.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (imageUrl) createPayload.imageUrl = imageUrl;
      await setDoc(doc(db, 'reward_items', id), createPayload);
    }

    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: `${params.admin.firstName} ${params.admin.lastName}`,
      actorRole: 'admin',
      action: params.existingReward
        ? 'Coin do‘koni sovg‘asi tahrirlandi'
        : 'Coin do‘koniga yangi sovg‘a qo‘shildi',
      entityType: 'reward',
      entityId: id,
      details: `${title} (${costCoins} Coin, zaxira: ${stock} dona)`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `reward_items/${id}`);
  }
}

export async function deleteRewardItemByAdmin(
  admin: UserAccount,
  reward: RewardItem
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reward_items', reward.id));
    await writeAuditLog({
      actorId: admin.uid,
      actorName: `${admin.firstName} ${admin.lastName}`,
      actorRole: 'admin',
      action: 'Coin do‘konidan sovg‘a o‘chirildi',
      entityType: 'reward',
      entityId: reward.id,
      details: `${reward.title} (${reward.costCoins} Coin)`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reward_items/${reward.id}`);
  }
}

export async function redeemRewardCoin(params: {
  student: UserAccount;
  reward: RewardItem;
  availableCoins: number;
}): Promise<string> {
  const classId = params.student.classId || '';
  const className = params.student.className || '';
  if (!classId || !className) {
    throw new Error('Sovg‘a buyurtma qilish uchun sinf biriktirilgan bo‘lishi zarur.');
  }
  if (params.availableCoins < params.reward.costCoins) {
    throw new Error(
      `IDUM Coin balansingiz yetarli emas (${params.availableCoins} / ${params.reward.costCoins} Coin).`
    );
  }

  const id = newId('reward_redemptions');
  const rewardRef = doc(db, 'reward_items', params.reward.id);
  const redemptionRef = doc(db, 'reward_redemptions', id);

  try {
    await runTransaction(db, async (tx) => {
      const rewardSnap = await tx.get(rewardRef);
      let effectiveCost = params.reward.costCoins;
      let effectiveTitle = params.reward.title;

      if (rewardSnap.exists()) {
        const rewardData = rewardSnap.data() as RewardItem;
        if (rewardData.isActive === false) {
          throw new Error('Ushbu sovg‘a hozircha do‘kondan vaqtincha yopilgan.');
        }
        const currentStock = typeof rewardData.stock === 'number' ? rewardData.stock : 0;
        if (currentStock < 1) {
          throw new Error('Ushbu sovg‘a omborda tugagan (0 dona qoldi).');
        }
        effectiveCost = rewardData.costCoins;
        effectiveTitle = rewardData.title;
        if (params.availableCoins < effectiveCost) {
          throw new Error(
            `IDUM Coin balansingiz yetarli emas (${params.availableCoins} / ${effectiveCost} Coin).`
          );
        }
        tx.update(rewardRef, {
          stock: currentStock - 1,
          lastRedemptionId: id,
          updatedAt: serverTimestamp(),
        });
      }

      const payload: Omit<RewardRedemption, 'createdAt' | 'updatedAt'> & {
        createdAt: unknown;
        updatedAt: unknown;
      } = {
        id,
        rewardId: params.reward.id,
        rewardTitle: clampStr(effectiveTitle, 180),
        costCoins: effectiveCost,
        studentId: params.student.uid,
        studentName: clampStr(`${params.student.firstName} ${params.student.lastName}`, 160),
        classId,
        className: clampStr(className, FIELD_LIMITS.classNameMax),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      tx.set(redemptionRef, payload);
    });

    await writeAuditLog({
      actorId: params.student.uid,
      actorName: `${params.student.firstName} ${params.student.lastName}`,
      actorRole: 'student',
      action: 'IDUM Coin evaziga sovg‘a buyurtma qilindi',
      entityType: 'reward',
      entityId: id,
      studentId: params.student.uid,
      classId,
      details: `${params.reward.title} (${params.reward.costCoins} IDUM Coin)`,
    });

    return id;
  } catch (error) {
    if (error instanceof Error && !('code' in error)) throw error;
    handleFirestoreError(error, OperationType.CREATE, `reward_redemptions/${id}`);
  }
}

export async function updateRewardRedemptionStatus(params: {
  admin: UserAccount;
  redemption: RewardRedemption;
  status: Exclude<RewardRedemptionStatus, 'pending'>;
  adminNote?: string;
}): Promise<void> {
  const adminNote = clampStr(
    params.adminNote ||
      (params.status === 'fulfilled'
        ? 'Sovg‘a kutubxona/ma’muriyat orqali topshirildi.'
        : 'Buyurtma bekor qilindi, coin balansga qaytarildi.'),
    300
  );
  const redemptionRef = doc(db, 'reward_redemptions', params.redemption.id);
  const rewardRef = doc(db, 'reward_items', params.redemption.rewardId);

  try {
    await runTransaction(db, async (tx) => {
      const redSnap = await tx.get(redemptionRef);
      const rewardSnap = await tx.get(rewardRef);
      const wasPending = redSnap.exists() && (redSnap.data() as RewardRedemption).status === 'pending';

      tx.update(redemptionRef, {
        status: params.status,
        adminNote,
        updatedAt: serverTimestamp(),
      });

      if (params.status === 'cancelled' && wasPending && rewardSnap.exists()) {
        const rewardData = rewardSnap.data() as RewardItem;
        const currentStock = typeof rewardData.stock === 'number' ? rewardData.stock : 0;
        tx.update(rewardRef, {
          stock: currentStock + 1,
          updatedAt: serverTimestamp(),
        });
      }
    });

    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: `${params.admin.firstName} ${params.admin.lastName}`,
      actorRole: 'admin',
      action:
        params.status === 'fulfilled'
          ? 'IDUM Coin sovg‘asi topshirildi'
          : 'IDUM Coin buyurtmasi bekor qilindi',
      entityType: 'reward',
      entityId: params.redemption.id,
      studentId: params.redemption.studentId,
      classId: params.redemption.classId,
      details: `${params.redemption.studentName} — ${params.redemption.rewardTitle}: ${adminNote}`,
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `reward_redemptions/${params.redemption.id}`
    );
  }
}

// ==========================================
// HOMEWORK & LESSON MATERIALS MODULE
// ==========================================

async function syncHomeworkToMatchingSchedules(params: {
  classId: string;
  subject: string;
  lessonOrder: number;
  scheduleId?: string;
  homeworkText: string;
}): Promise<number> {
  const homeworkClamped = clampStr(params.homeworkText, 500);
  if (!homeworkClamped) return 0;

  let updatedCount = 0;
  try {
    if (params.scheduleId) {
      await updateDoc(doc(db, 'schedules', params.scheduleId), {
        homework: homeworkClamped,
        updatedAt: serverTimestamp(),
      });
      updatedCount += 1;
    }

    const snap = await getDocs(
      query(collection(db, 'schedules'), where('classId', '==', params.classId))
    );
    const subjLower = params.subject.trim().toLowerCase();
    for (const d of snap.docs) {
      if (params.scheduleId && d.id === params.scheduleId) continue;
      const entry = d.data() as ScheduleEntry;
      const subjectMatch = entry.subject.trim().toLowerCase() === subjLower;
      const orderMatch = !params.lessonOrder || entry.lessonOrder === params.lessonOrder;
      if (subjectMatch && orderMatch) {
        await updateDoc(doc(db, 'schedules', d.id), {
          homework: homeworkClamped,
          updatedAt: serverTimestamp(),
        });
        updatedCount += 1;
      }
    }
  } catch {
    // non-blocking schedule sync if teacher lacks permission on a cross-teacher slot
  }
  return updatedCount;
}

export async function createHomeworkByTeacher(params: {
  teacher: UserAccount;
  schoolClass: SchoolClass;
  subject: string;
  lessonOrder?: number;
  title: string;
  description: string;
  dueDate: string;
  materialTitle?: string;
  materialUrl?: string;
  questions?: HomeworkQuizQuestion[];
  coinReward?: number;
}): Promise<string> {
  const id = newId('homeworks');
  const teacherName = clampStr(`${params.teacher.firstName} ${params.teacher.lastName}`, 160);
  const title = clampStr(params.title, 180);
  const description = clampStr(params.description, 2000);
  const subject = clampStr(params.subject, FIELD_LIMITS.subjectMax);
  const materialTitle = clampStr(params.materialTitle || '', 160);
  const materialUrl = clampStr(params.materialUrl || '', 500);
  const normalizedOrder = Math.min(10, Math.max(1, Number(params.lessonOrder) || 1));

  if (!title || description.length < 2) {
    throw new Error('Vazifa sarlavhasi va tavsifini to‘liq kiriting.');
  }
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(params.dueDate)) {
    throw new Error('Topshirish muddati noto‘g‘ri formatda (YYYY-MM-DD).');
  }
  if (materialUrl && !/^https?:\/\//i.test(materialUrl)) {
    throw new Error('Dars materiali havolasi https:// yoki http:// bilan boshlanishi kerak.');
  }

  let cleanQuestions: HomeworkQuizQuestion[] | undefined;
  if (params.questions && params.questions.length > 0) {
    const validQuestions = params.questions
      .filter(
        (q) =>
          q.question.trim().length > 0 &&
          Array.isArray(q.options) &&
          q.options.length === 4 &&
          q.options.every((opt) => opt.trim().length > 0)
      )
      .slice(0, 5)
      .map((q) => ({
        question: clampStr(q.question, 300),
        options: q.options.slice(0, 4).map((o) => clampStr(o, 180)),
        correctIndex: Math.max(0, Math.min(3, Math.round(q.correctIndex || 0))),
      }));
    if (validQuestions.length < 3 || validQuestions.length > 5) {
      throw new Error('Uyga vazifa testi yoqilgan bo‘lsa, 3 tadan 5 tagacha to‘liq 4 variantli savol kiriting.');
    }
    cleanQuestions = validQuestions;
  }

  const coinReward = Math.max(0, Math.min(50, Math.round(Number(params.coinReward ?? 10))));

  const payload: Record<string, unknown> = {
    id,
    classId: params.schoolClass.id,
    className: clampStr(params.schoolClass.name, FIELD_LIMITS.classNameMax),
    subject,
    teacherId: params.teacher.uid,
    teacherName,
    lessonOrder: normalizedOrder,
    title,
    description,
    dueDate: params.dueDate,
    coinReward,
    isPublished: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (materialTitle) payload.materialTitle = materialTitle;
  if (materialUrl) payload.materialUrl = materialUrl;
  if (cleanQuestions) payload.questions = cleanQuestions;

  try {
    await setDoc(doc(db, 'homeworks', id), payload);
    await syncHomeworkToMatchingSchedules({
      classId: params.schoolClass.id,
      subject,
      lessonOrder: normalizedOrder,
      homeworkText: `${title} — ${description}`,
    });
    await writeAuditLog({
      actorId: params.teacher.uid,
      actorName: teacherName,
      actorRole: params.teacher.role,
      action: cleanQuestions
        ? 'Testli interaktiv uyga vazifa berildi'
        : 'Uyga vazifa va material biriktirildi',
      entityType: 'homework',
      entityId: id,
      classId: params.schoolClass.id,
      details: `${params.schoolClass.name} · ${subject}: ${title} (Muddat: ${params.dueDate}${
        cleanQuestions ? `, ${cleanQuestions.length} ta test savoli` : ''
      })`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `homeworks/${id}`);
  }
}

export async function saveLessonHomeworkByTeacher(params: {
  teacher: UserAccount;
  schoolClass: SchoolClass;
  subject: string;
  lessonOrder: number;
  scheduleId?: string;
  homeworkText: string;
  dueDate: string;
  materialTitle?: string;
  materialUrl?: string;
}): Promise<{ homeworkId: string; syncedSchedules: number }> {
  const teacherName = clampStr(`${params.teacher.firstName} ${params.teacher.lastName}`, 160);
  const subject = clampStr(params.subject, FIELD_LIMITS.subjectMax);
  const homeworkText = clampStr(params.homeworkText, 2000);
  const materialTitle = clampStr(params.materialTitle || '', 160);
  const materialUrl = clampStr(params.materialUrl || '', 500);
  const normalizedOrder = Math.min(10, Math.max(1, Number(params.lessonOrder) || 1));

  if (!subject || homeworkText.length < 2) {
    throw new Error('Fan nomi va uyga vazifa matnini to‘liq kiriting.');
  }
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(params.dueDate)) {
    throw new Error('Topshirish muddati noto‘g‘ri formatda (YYYY-MM-DD).');
  }
  if (materialUrl && !/^https?:\/\//i.test(materialUrl)) {
    throw new Error('Dars materiali havolasi https:// yoki http:// bilan boshlanishi kerak.');
  }

  const id = newId('homeworks');
  const title = clampStr(`${subject} (${normalizedOrder}-dars uyga vazifasi)`, 180);
  const payload: Record<string, unknown> = {
    id,
    classId: params.schoolClass.id,
    className: clampStr(params.schoolClass.name, FIELD_LIMITS.classNameMax),
    subject,
    teacherId: params.teacher.uid,
    teacherName,
    lessonOrder: normalizedOrder,
    title,
    description: homeworkText,
    dueDate: params.dueDate,
    coinReward: 10,
    isPublished: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (materialTitle) payload.materialTitle = materialTitle;
  if (materialUrl) payload.materialUrl = materialUrl;

  try {
    await setDoc(doc(db, 'homeworks', id), payload);
    const syncedSchedules = await syncHomeworkToMatchingSchedules({
      classId: params.schoolClass.id,
      subject,
      lessonOrder: normalizedOrder,
      scheduleId: params.scheduleId,
      homeworkText,
    });
    await writeAuditLog({
      actorId: params.teacher.uid,
      actorName: teacherName,
      actorRole: params.teacher.role,
      action: 'Dars jadvaliga uyga vazifa biriktirildi',
      entityType: 'homework',
      entityId: id,
      classId: params.schoolClass.id,
      details: `${params.schoolClass.name} · ${normalizedOrder}-dars (${subject}): ${clampStr(homeworkText, 120)}`,
    });
    return { homeworkId: id, syncedSchedules };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `homeworks/${id}`);
  }
}

export async function deleteHomeworkByTeacher(
  teacher: UserAccount,
  homework: HomeworkItem
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'homeworks', homework.id));
    await writeAuditLog({
      actorId: teacher.uid,
      actorName: `${teacher.firstName} ${teacher.lastName}`,
      actorRole: teacher.role,
      action: 'Uyga vazifa o‘chirildi',
      entityType: 'homework',
      entityId: homework.id,
      classId: homework.classId,
      details: `${homework.className} · ${homework.subject}: ${homework.title}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `homeworks/${homework.id}`);
  }
}

export async function toggleHomeworkCompletionByStudent(params: {
  student: UserAccount;
  homework: HomeworkItem;
  completed: boolean;
  note?: string;
}): Promise<void> {
  const completionId = `${params.homework.id}_${params.student.uid}`;
  const ref = doc(db, 'homework_completions', completionId);
  const studentName = clampStr(`${params.student.firstName} ${params.student.lastName}`, 160);
  const note = clampStr(params.note || '', 300);

  try {
    const snap = await getDoc(ref);
    const nextStatus: HomeworkCompletionStatus = params.completed ? 'submitted' : 'revision_requested';
    if (snap.exists()) {
      const existing = snap.data() as HomeworkCompletion;
      const updatePayload: Record<string, unknown> = {
        completed: existing.status === 'approved' ? true : false,
        status: existing.status === 'approved' ? 'approved' : nextStatus,
        updatedAt: serverTimestamp(),
      };
      if (note) updatePayload.note = note;
      await updateDoc(ref, updatePayload);
    } else {
      const createPayload: Record<string, unknown> = {
        id: completionId,
        homeworkId: params.homework.id,
        classId: params.homework.classId,
        studentId: params.student.uid,
        studentName,
        teacherId: params.homework.teacherId,
        completed: false,
        status: 'submitted',
        coinsAwarded: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (note) createPayload.note = note;
      await setDoc(ref, createPayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `homework_completions/${completionId}`);
  }
}

export async function submitHomeworkByStudent(params: {
  student: UserAccount;
  homework: HomeworkItem;
  note?: string;
  selectedAnswers?: number[];
}): Promise<{
  status: HomeworkCompletionStatus;
  completed: boolean;
  quizCorrectCount?: number;
  quizTotalQuestions?: number;
  coinsAwarded: number;
}> {
  const completionId = `${params.homework.id}_${params.student.uid}`;
  const ref = doc(db, 'homework_completions', completionId);
  const studentName = clampStr(`${params.student.firstName} ${params.student.lastName}`, 160);
  const note = clampStr(params.note || '', 300);
  const questions = params.homework.questions || [];
  const hasQuiz = questions.length >= 3;

  try {
    const snap = await getDoc(ref);
    const existingCoins = snap.exists() ? ((snap.data() as HomeworkCompletion).coinsAwarded || 0) : 0;

    if (hasQuiz) {
      const normalized = questions.map((_, idx) => {
        const val = params.selectedAnswers?.[idx];
        return typeof val === 'number' && val >= 0 && val <= 3 ? val : -1;
      });
      if (normalized.some((a) => a < 0)) {
        throw new Error('Iltimos, barcha test savollariga javob belgilang.');
      }

      let correctCount = 0;
      questions.forEach((q, idx) => {
        if (normalized[idx] === q.correctIndex) correctCount += 1;
      });

      const passNeeded = Math.ceil(questions.length * 0.6);
      const passed = correctCount >= passNeeded;
      const targetCoinReward = Math.min(10, Math.max(0, params.homework.coinReward ?? 10));
      const coinsAwarded = existingCoins > 0 ? existingCoins : passed ? targetCoinReward : 0;
      const status: HomeworkCompletionStatus = passed ? 'approved' : 'revision_requested';
      const completed = passed;

      if (snap.exists()) {
        const updatePayload: Record<string, unknown> = {
          completed,
          status,
          selectedAnswers: normalized,
          quizCorrectCount: correctCount,
          quizTotalQuestions: questions.length,
          coinsAwarded,
          updatedAt: serverTimestamp(),
        };
        if (note) updatePayload.note = note;
        await updateDoc(ref, updatePayload);
      } else {
        const createPayload: Record<string, unknown> = {
          id: completionId,
          homeworkId: params.homework.id,
          classId: params.homework.classId,
          studentId: params.student.uid,
          studentName,
          teacherId: params.homework.teacherId,
          completed,
          status,
          selectedAnswers: normalized,
          quizCorrectCount: correctCount,
          quizTotalQuestions: questions.length,
          coinsAwarded,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (note) createPayload.note = note;
        await setDoc(ref, createPayload);
      }

      return {
        status,
        completed,
        quizCorrectCount: correctCount,
        quizTotalQuestions: questions.length,
        coinsAwarded,
      };
    }

    const status: HomeworkCompletionStatus = 'submitted';
    if (snap.exists()) {
      const updatePayload: Record<string, unknown> = {
        completed: false,
        status,
        updatedAt: serverTimestamp(),
      };
      if (note) updatePayload.note = note;
      await updateDoc(ref, updatePayload);
    } else {
      const createPayload: Record<string, unknown> = {
        id: completionId,
        homeworkId: params.homework.id,
        classId: params.homework.classId,
        studentId: params.student.uid,
        studentName,
        teacherId: params.homework.teacherId,
        completed: false,
        status,
        coinsAwarded: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (note) createPayload.note = note;
      await setDoc(ref, createPayload);
    }

    return {
      status,
      completed: false,
      coinsAwarded: existingCoins,
    };
  } catch (error) {
    if (error instanceof Error && !('code' in error)) throw error;
    handleFirestoreError(error, OperationType.WRITE, `homework_completions/${completionId}`);
  }
}

export async function reviewHomeworkSubmissionByTeacher(params: {
  teacher: UserAccount;
  homework: HomeworkItem;
  studentId: string;
  studentName: string;
  decision: 'approved' | 'revision_requested';
  feedback?: string;
}): Promise<void> {
  const completionId = `${params.homework.id}_${params.studentId}`;
  const ref = doc(db, 'homework_completions', completionId);
  const teacherName = clampStr(`${params.teacher.firstName} ${params.teacher.lastName}`, 160);
  const studentName = clampStr(params.studentName, 160);
  const teacherFeedback = clampStr(
    params.feedback ||
      (params.decision === 'approved'
        ? 'Vazifa to‘liq bajarilgan. +10 IDUM Coin qo‘shildi!'
        : 'Iltimos, vazifani qayta ko‘rib to‘ldiring.'),
    400
  );
  const coinsAwarded =
    params.decision === 'approved' ? Math.min(50, Math.max(0, params.homework.coinReward ?? 10)) : 0;

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        completed: params.decision === 'approved',
        status: params.decision,
        coinsAwarded,
        teacherFeedback,
        reviewedBy: params.teacher.uid,
        reviewedByName: teacherName,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: completionId,
        homeworkId: params.homework.id,
        classId: params.homework.classId,
        studentId: params.studentId,
        studentName,
        teacherId: params.homework.teacherId,
        completed: params.decision === 'approved',
        status: params.decision,
        coinsAwarded,
        teacherFeedback,
        reviewedBy: params.teacher.uid,
        reviewedByName: teacherName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await writeAuditLog({
      actorId: params.teacher.uid,
      actorName: teacherName,
      actorRole: params.teacher.role,
      action:
        params.decision === 'approved'
          ? 'Uyga vazifa qabul qilindi (+IDUM Coin)'
          : 'Uyga vazifa qayta ishlashga yuborildi',
      entityType: 'homework',
      entityId: params.homework.id,
      studentId: params.studentId,
      classId: params.homework.classId,
      details: `${studentName} · ${params.homework.title}: ${
        params.decision === 'approved' ? `Qabul qilindi (+${coinsAwarded} Coin)` : 'Qayta ishlash'
      }`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `homework_completions/${completionId}`);
  }
}

// ==========================================
// QUICK ONLINE TESTS (AUTO-GRADING + IDUM COIN)
// ==========================================

export async function createOnlineTestByTeacher(params: {
  teacher: UserAccount;
  schoolClass: SchoolClass;
  subject: string;
  title: string;
  description?: string;
  durationMinutes: number;
  coinReward: number;
  dueDate?: string;
  questions: OnlineTestQuestion[];
}): Promise<string> {
  const id = newId('online_tests');
  const teacherName = clampStr(`${params.teacher.firstName} ${params.teacher.lastName}`, 160);
  const title = clampStr(params.title, 180);
  const subject = clampStr(params.subject, FIELD_LIMITS.subjectMax);
  const description = clampStr(params.description || '', 600);
  const cleanQuestions = params.questions
    .filter(
      (q) =>
        q.question.trim().length > 0 &&
        Array.isArray(q.options) &&
        q.options.filter((o) => o.trim().length > 0).length >= 2
    )
    .slice(0, 20)
    .map((q) => ({
      question: clampStr(q.question, 300),
      options: q.options.slice(0, 4).map((o) => clampStr(o, 180)),
      correctIndex: Math.max(0, Math.min(3, Number(q.correctIndex) || 0)),
    }));

  if (!title) {
    throw new Error('Test sarlavhasini kiriting.');
  }
  if (cleanQuestions.length < 1) {
    throw new Error('Kamida 1 ta to‘liq savol va javob variantlarini kiriting.');
  }

  const durationMinutes = Math.min(180, Math.max(2, Math.round(params.durationMinutes || 10)));
  const coinReward = Math.min(200, Math.max(5, Math.round(params.coinReward || 20)));

  const payload: Record<string, unknown> = {
    id,
    classId: params.schoolClass.id,
    className: clampStr(params.schoolClass.name, FIELD_LIMITS.classNameMax),
    subject,
    teacherId: params.teacher.uid,
    teacherName,
    homeroomTeacherId: params.schoolClass.homeroomTeacherId || '',
    title,
    durationMinutes,
    coinReward,
    questionsCount: cleanQuestions.length,
    questions: cleanQuestions,
    isPublished: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (description) payload.description = description;
  if (params.dueDate) payload.dueDate = clampStr(params.dueDate, 20);

  try {
    await setDoc(doc(db, 'online_tests', id), payload);
    await writeAuditLog({
      actorId: params.teacher.uid,
      actorName: teacherName,
      actorRole: params.teacher.role,
      action: 'Tezkor onlayn test yaratildi',
      entityType: 'online_test',
      entityId: id,
      classId: params.schoolClass.id,
      details: `${params.schoolClass.name} · ${subject}: "${title}" (${cleanQuestions.length} ta savol, +${coinReward} IDUM Coin)`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `online_tests/${id}`);
  }
}

export async function deleteOnlineTestByTeacher(
  teacher: UserAccount,
  test: OnlineTest
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'online_tests', test.id));
    await writeAuditLog({
      actorId: teacher.uid,
      actorName: `${teacher.firstName} ${teacher.lastName}`,
      actorRole: teacher.role,
      action: 'Onlayn test o‘chirildi',
      entityType: 'online_test',
      entityId: test.id,
      classId: test.classId,
      details: `${test.className} · ${test.subject}: ${test.title}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `online_tests/${test.id}`);
  }
}

export async function submitOnlineTestByStudent(params: {
  student: UserAccount;
  test: OnlineTest;
  selectedAnswers: number[];
}): Promise<OnlineTestSubmission> {
  const totalQuestions = params.test.questions.length;
  if (totalQuestions < 1) {
    throw new Error('Test savollari topilmadi.');
  }
  const normalizedAnswers = params.test.questions.map((_, idx) => {
    const val = params.selectedAnswers[idx];
    return typeof val === 'number' && val >= 0 && val <= 3 ? val : -1;
  });

  let correctCount = 0;
  params.test.questions.forEach((q, idx) => {
    if (normalizedAnswers[idx] === q.correctIndex) {
      correctCount += 1;
    }
  });

  const percentage = Math.round((correctCount / totalQuestions) * 100);
  let score = 0;
  if (percentage >= 86) score = 5;
  else if (percentage >= 70) score = 4;
  else if (percentage >= 50) score = 3;
  else if (percentage >= 25) score = 2;
  else if (correctCount > 0) score = 1;
  else score = 0;

  const coinsEarned =
    score >= 4
      ? params.test.coinReward
      : score === 3
        ? Math.max(5, Math.round(params.test.coinReward * 0.6))
        : 5;

  const submissionId = `${params.test.id}_${params.student.uid}`;
  const gradeId = `testgrade_${params.test.id}_${params.student.uid}`;
  const studentName = clampStr(`${params.student.firstName} ${params.student.lastName}`, 160);
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  try {
    const existingSub = await getDoc(doc(db, 'test_submissions', submissionId));
    if (existingSub.exists()) {
      throw new Error('Siz ushbu onlayn testni allaqachon yechib bo‘lgansiz.');
    }

    const batch = writeBatch(db);
    const submissionDoc: Omit<OnlineTestSubmission, 'createdAt'> & { createdAt: unknown } = {
      id: submissionId,
      testId: params.test.id,
      testTitle: clampStr(params.test.title, 180),
      classId: params.test.classId,
      className: clampStr(params.test.className, FIELD_LIMITS.classNameMax),
      subject: clampStr(params.test.subject, FIELD_LIMITS.subjectMax),
      teacherId: params.test.teacherId,
      studentId: params.student.uid,
      studentName,
      selectedAnswers: normalizedAnswers,
      correctCount,
      totalQuestions,
      percentage,
      score,
      coinsEarned,
      createdAt: serverTimestamp(),
    };
    batch.set(doc(db, 'test_submissions', submissionId), submissionDoc);

    batch.set(doc(db, 'grades', gradeId), {
      id: gradeId,
      studentId: params.student.uid,
      studentName,
      classId: params.test.classId,
      className: clampStr(params.test.className, FIELD_LIMITS.classNameMax),
      subject: clampStr(params.test.subject, FIELD_LIMITS.subjectMax),
      teacherId: params.test.teacherId,
      teacherName: clampStr(params.test.teacherName, 160),
      homeroomTeacherId: params.test.homeroomTeacherId || '',
      score,
      date: todayIso,
      lessonOrder: 1,
      comment: clampStr(
        `Onlayn test: ${params.test.title} (${correctCount}/${totalQuestions} · ${percentage}%, +${coinsEarned} Coin)`,
        FIELD_LIMITS.commentMax
      ),
      source: 'online_test',
      testId: params.test.id,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    await applyStudentRankingDelta({
      student: {
        uid: params.student.uid,
        firstName: params.student.firstName,
        lastName: params.student.lastName,
        classId: params.test.classId,
        className: params.test.className,
      },
      deltaSum: score,
      deltaCount: 1,
      subject: params.test.subject,
    });

    await writeAuditLog({
      actorId: params.student.uid,
      actorName: studentName,
      actorRole: 'student',
      action: 'Onlayn test yakunlandi',
      entityType: 'online_test',
      entityId: params.test.id,
      studentId: params.student.uid,
      classId: params.test.classId,
      details: `${params.test.subject} · "${params.test.title}": ${correctCount}/${totalQuestions} (${percentage}%) -> ${score} ball, +${coinsEarned} IDUM Coin`,
    });

    return {
      ...submissionDoc,
      createdAt: undefined,
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('allaqachon')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `test_submissions/${submissionId}`);
  }
}

// ==========================================
// HOMEROOM CLASS ANNOUNCEMENTS & READ RECEIPTS
// ==========================================

export async function sendClassAnnouncementByHomeroomTeacher(params: {
  teacher: UserAccount;
  schoolClass: SchoolClass;
  category: string;
  title: string;
  message: string;
}): Promise<string> {
  const id = newId('class_announcements');
  const teacherName = clampStr(`${params.teacher.firstName} ${params.teacher.lastName}`, 160);
  const title = clampStr(params.title, 180);
  const message = clampStr(params.message, 2000);
  const category = clampStr(params.category || 'Sinf e’loni', 80);

  if (!title || message.length < 3) {
    throw new Error('E’lon sarlavhasi va xabar matnini kiriting.');
  }

  try {
    await setDoc(doc(db, 'class_announcements', id), {
      id,
      classId: params.schoolClass.id,
      className: clampStr(params.schoolClass.name, FIELD_LIMITS.classNameMax),
      teacherId: params.teacher.uid,
      teacherName,
      category,
      title,
      message,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await writeAuditLog({
      actorId: params.teacher.uid,
      actorName: teacherName,
      actorRole: params.teacher.role,
      action: 'Sinf rahbari e’loni yuborildi',
      entityType: 'announcement',
      entityId: id,
      classId: params.schoolClass.id,
      details: `${params.schoolClass.name} ota-onalariga [${category}]: ${title}`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `class_announcements/${id}`);
  }
}

export async function deleteClassAnnouncementByTeacher(
  teacher: UserAccount,
  announcement: ClassAnnouncement
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'class_announcements', announcement.id));
    await writeAuditLog({
      actorId: teacher.uid,
      actorName: `${teacher.firstName} ${teacher.lastName}`,
      actorRole: teacher.role,
      action: 'Sinf e’loni o‘chirildi',
      entityType: 'announcement',
      entityId: announcement.id,
      classId: announcement.classId,
      details: `${announcement.className}: ${announcement.title}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `class_announcements/${announcement.id}`);
  }
}

export async function markClassAnnouncementReadByParent(params: {
  parent: UserAccount;
  announcement: ClassAnnouncement;
}): Promise<void> {
  const readId = `${params.announcement.id}_${params.parent.uid}`;
  const parentName = clampStr(`${params.parent.firstName} ${params.parent.lastName}`, 160);
  const studentId = params.parent.childStudentId || '';
  const studentName = clampStr(params.parent.childStudentName || "O'quvchi", 160);

  if (!studentId) {
    throw new Error('Farzandingiz profili topilmadi.');
  }

  try {
    await setDoc(doc(db, 'announcement_reads', readId), {
      id: readId,
      announcementId: params.announcement.id,
      classId: params.announcement.classId,
      teacherId: params.announcement.teacherId,
      parentId: params.parent.uid,
      parentName,
      studentId,
      studentName,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `announcement_reads/${readId}`);
  }
}

// ==========================================
// STUDENT OLYMPIAD CERTIFICATES PORTFOLIO
// ==========================================

export async function createStudentCertificate(params: {
  student: UserAccount;
  title: string;
  subject: string;
  olympiadLevel: OlympiadLevel;
  place: string;
  issuedDate: string;
  issuer: string;
  certificateNumber?: string;
}): Promise<string> {
  const classId = params.student.classId || '';
  const className = params.student.className || '';
  if (!classId || !className) {
    throw new Error('Sertifikat qo‘shish uchun sinfingiz biriktirilgan bo‘lishi kerak.');
  }
  const id = newId('student_certificates');
  const studentName = clampStr(`${params.student.firstName} ${params.student.lastName}`, 160);
  const title = clampStr(params.title, 200);
  const subject = clampStr(params.subject, FIELD_LIMITS.subjectMax);
  const place = clampStr(params.place, 80);
  const issuer = clampStr(params.issuer, 180);
  const certificateNumber = clampStr(params.certificateNumber || '', 80);

  if (title.length < 2 || issuer.length < 2) {
    throw new Error('Olimpiada/sertifikat nomi va beruvchi tashkilotni kiriting.');
  }

  const payload: Record<string, unknown> = {
    id,
    studentId: params.student.uid,
    studentName,
    classId,
    className: clampStr(className, FIELD_LIMITS.classNameMax),
    title,
    subject,
    olympiadLevel: params.olympiadLevel,
    place,
    issuedDate: clampStr(params.issuedDate, 20),
    issuer,
    verifiedByStaff: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (certificateNumber) payload.certificateNumber = certificateNumber;

  try {
    await setDoc(doc(db, 'student_certificates', id), payload);
    await writeAuditLog({
      actorId: params.student.uid,
      actorName: studentName,
      actorRole: params.student.role,
      action: 'Portfelga olimpiada sertifikati qo‘shildi',
      entityType: 'certificate',
      entityId: id,
      studentId: params.student.uid,
      classId,
      details: `[${params.olympiadLevel}] ${subject} — ${title} (${place})`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `student_certificates/${id}`);
  }
}

export async function deleteStudentCertificate(
  actor: UserAccount,
  cert: StudentCertificate
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'student_certificates', cert.id));
    await writeAuditLog({
      actorId: actor.uid,
      actorName: `${actor.firstName} ${actor.lastName}`,
      actorRole: actor.role,
      action: 'Sertifikat portfeldan o‘chirildi',
      entityType: 'certificate',
      entityId: cert.id,
      studentId: cert.studentId,
      classId: cert.classId,
      details: `${cert.title} (${cert.subject})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `student_certificates/${cert.id}`);
  }
}

export async function verifyStudentCertificateByStaff(params: {
  staff: UserAccount;
  cert: StudentCertificate;
  verified: boolean;
}): Promise<void> {
  const staffName = clampStr(`${params.staff.firstName} ${params.staff.lastName}`, 160);
  try {
    await updateDoc(doc(db, 'student_certificates', params.cert.id), {
      verifiedByStaff: params.verified,
      verifiedByName: staffName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `student_certificates/${params.cert.id}`);
  }
}

// ==========================================
// E-KUTUBXONA (PDF LIBRARY) MANAGEMENT (ADMIN)
// ==========================================

export const LIBRARY_BOOKS_SEED_KEY = 'library_books_v1';
export const MAX_LIBRARY_PDF_BYTES = 650 * 1024;

export async function readPdfFileAsDataUrl(file: File): Promise<{
  dataUrl: string;
  fileName: string;
  fileSizeKb: number;
}> {
  const lowerName = (file.name || '').toLowerCase();
  const mime = (file.type || '').toLowerCase();
  const isPdfExt = lowerName.endsWith('.pdf');
  const isPdfMime = mime === 'application/pdf' || mime === 'application/x-pdf';
  if (!isPdfExt && !isPdfMime) {
    throw new Error('Faqat .pdf formatidagi kitob faylini yuklash mumkin.');
  }
  if (mime && !isPdfMime && !isPdfExt) {
    throw new Error('Faqat .pdf formatidagi kitob faylini yuklash mumkin.');
  }
  if (file.size <= 0) {
    throw new Error('Tanlangan PDF fayl bo‘sh yoki shikastlangan.');
  }
  if (file.size > MAX_LIBRARY_PDF_BYTES) {
    throw new Error(
      'Yuklanayotgan PDF fayl hajmi 650 KB dan oshmasligi kerak. Kattaroq darsliklar uchun tashqi PDF havola (URL) usulidan foydalaning.'
    );
  }

  const headerBytes = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  const headerText = String.fromCharCode(...headerBytes);
  if (headerText !== '%PDF-') {
    throw new Error('Tanlangan fayl haqiqiy PDF hujjat emas (%PDF- sarlavhasi topilmadi).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('PDF faylni o‘qib bo‘lmadi.'));
      }
    };
    reader.onerror = () => reject(new Error('PDF faylni o‘qishda xatolik yuz berdi.'));
    reader.readAsDataURL(file);
  });

  const commaIdx = rawDataUrl.indexOf(',');
  const base64Part = commaIdx >= 0 ? rawDataUrl.slice(commaIdx + 1) : '';
  if (!base64Part) {
    throw new Error('PDF fayl ma’lumotlari bo‘sh chiqdi.');
  }

  const dataUrl = `data:application/pdf;base64,${base64Part}`;
  if (dataUrl.length > FIELD_LIMITS.pdfUrlMax) {
    throw new Error(
      'PDF fayl kodlanganda ruxsat etilgan hajmdan oshib ketdi. Kichikroq PDF tanlang yoki URL havola kiriting.'
    );
  }

  return {
    dataUrl,
    fileName: clampStr(file.name || 'kitob.pdf', 180),
    fileSizeKb: Math.max(1, Math.round(file.size / 1024)),
  };
}

export function createPdfBlobUrl(pdfSource: string): { url: string; revoke: boolean } | null {
  const trimmed = (pdfSource || '').trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('data:application/pdf;base64,')) {
    try {
      const base64 = trimmed.slice('data:application/pdf;base64,'.length);
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: 'application/pdf' });
      return { url: URL.createObjectURL(blob), revoke: true };
    } catch {
      return null;
    }
  }
  return { url: trimmed, revoke: false };
}

export async function ensureLibraryBooksSeededByAdmin(
  admin: UserAccount
): Promise<{ seeded: boolean; count: number }> {
  try {
    const settingsRef = doc(db, 'school_settings', 'main');
    const settingsSnap = await getDoc(settingsRef);
    const settingsData = settingsSnap.exists() ? (settingsSnap.data() as SchoolSettings) : null;
    const seededList = settingsData?.seededClasses || [];
    const existingSnap = await getDocs(collection(db, 'library_books'));
    const existingMap = new Map(existingSnap.docs.map((d) => [d.id, d.data() as LibraryBook]));
    const adminName = clampStr(`${admin.firstName} ${admin.lastName}`, 160);

    const batch = writeBatch(db);
    let createdCount = 0;

    // Backfill totalCopies / reservedCount / quizQuestions on existing docs if missing
    for (const [id, data] of existingMap.entries()) {
      const needsPatch =
        typeof data.totalCopies !== 'number' ||
        typeof data.reservedCount !== 'number' ||
        (!data.quizQuestions && Boolean(BOOK_MINI_QUIZZES[id]));
      if (needsPatch) {
        batch.update(doc(db, 'library_books', id), {
          totalCopies: typeof data.totalCopies === 'number' ? data.totalCopies : 5,
          reservedCount: typeof data.reservedCount === 'number' ? data.reservedCount : 0,
          quizQuestions:
            data.quizQuestions && data.quizQuestions.length > 0
              ? data.quizQuestions
              : BOOK_MINI_QUIZZES[id] || [],
          updatedAt: serverTimestamp(),
        });
        createdCount += 1;
      }
    }

    if (!seededList.includes(LIBRARY_BOOKS_SEED_KEY)) {
      for (const book of LIBRARY_BOOKS) {
        if (existingMap.has(book.id)) continue;
        const chapters = (BOOK_READER_SUMMARIES[book.id] || []).slice(0, 30);
        const quizQuestions = (BOOK_MINI_QUIZZES[book.id] || []).slice(0, 5);
        batch.set(doc(db, 'library_books', book.id), {
          id: book.id,
          title: clampStr(book.title, 200),
          author: clampStr(book.author, 160),
          category: book.category,
          gradeLabel: clampStr(book.gradeLabel, 40),
          subject: clampStr(book.subject, 100),
          description: clampStr(book.description, 2000),
          pdfUrl: book.pdfUrl,
          pagesCount: Math.max(1, Math.min(5000, Math.round(book.pagesCount || 100))),
          chaptersSummary: chapters,
          quizQuestions,
          totalCopies: typeof book.totalCopies === 'number' ? book.totalCopies : 5,
          reservedCount: 0,
          fileName: '',
          fileSizeKb: 0,
          sourceType: 'url',
          isPublished: true,
          createdBy: admin.uid,
          createdByName: adminName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        createdCount += 1;
      }

      const nextSeeded = Array.from(new Set([...seededList, LIBRARY_BOOKS_SEED_KEY])).slice(0, 50);
      batch.set(
        settingsRef,
        {
          id: 'main',
          schoolName:
            settingsData?.schoolName ||
            '131-IDUM (Ixtisoslashtirilgan davlat umumta’lim maktabi)',
          academicYear: settingsData?.academicYear || '2026-2027',
          redFlagThreshold: settingsData?.redFlagThreshold ?? 3,
          zeroStreakThreshold: settingsData?.zeroStreakThreshold ?? 3,
          seededClasses: nextSeeded,
          updatedBy: admin.uid,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }

    if (createdCount === 0 && seededList.includes(LIBRARY_BOOKS_SEED_KEY)) {
      return { seeded: false, count: 0 };
    }

    await batch.commit();
    return { seeded: createdCount > 0, count: createdCount };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'library_books');
  }
}

export async function saveLibraryBookByAdmin(params: {
  admin: UserAccount;
  existingBook?: LibraryBook | null;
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
  fileName?: string;
  fileSizeKb?: number;
  sourceType: 'upload' | 'url';
  isPublished: boolean;
}): Promise<string> {
  const id = params.existingBook?.id || newId('book');
  const title = clampStr(params.title, 200);
  const author = clampStr(params.author, 160);
  const gradeLabel = clampStr(params.gradeLabel, 40);
  const subject = clampStr(params.subject, 100);
  const description = clampStr(params.description, 2000);
  const pdfUrl = (params.pdfUrl || '').trim();
  const pagesCount = Math.max(1, Math.min(5000, Math.round(Number(params.pagesCount) || 1)));
  const totalCopies = Math.max(0, Math.min(500, Math.round(Number(params.totalCopies ?? 5))));
  const chaptersSummary = (params.chaptersSummary || [])
    .map((line) => clampStr(line, 400))
    .filter(Boolean)
    .slice(0, 30);
  const quizQuestions = (params.quizQuestions || [])
    .filter((q) => q.question.trim() && q.options.filter((o) => o.trim()).length >= 2)
    .slice(0, 5)
    .map((q) => ({
      question: clampStr(q.question, 300),
      options: q.options.map((o) => clampStr(o, 200)).filter(Boolean).slice(0, 4),
      correctIndex: Math.max(0, Math.min(3, Math.round(q.correctIndex || 0))),
    }));
  const adminName = clampStr(`${params.admin.firstName} ${params.admin.lastName}`, 160);

  if (title.length < 2 || author.length < 2 || description.length < 2) {
    throw new Error('Kitob nomi, muallif va tavsif kamida 2 ta belgidan iborat bo‘lishi kerak.');
  }
  if (!gradeLabel || !subject) {
    throw new Error('Fan nomi va sinf ko‘rsatkichi kiritilishi shart.');
  }
  if (params.sourceType === 'upload') {
    if (!pdfUrl.startsWith('data:application/pdf;base64,')) {
      throw new Error('Yuklangan fayl faqat PDF formatida bo‘lishi kerak.');
    }
    if (pdfUrl.length > FIELD_LIMITS.pdfUrlMax) {
      throw new Error('PDF fayl hajmi ruxsat etilgan chegaradan oshib ketdi (max 650 KB).');
    }
  } else {
    if (!pdfUrl.startsWith('https://') && !pdfUrl.startsWith('http://')) {
      throw new Error('PDF havola https:// yoki http:// bilan boshlanishi kerak.');
    }
    try {
      new URL(pdfUrl);
    } catch {
      throw new Error('Kiritilgan PDF havola formati noto‘g‘ri.');
    }
    if (pdfUrl.length > FIELD_LIMITS.pdfUrlMax) {
      throw new Error('PDF havola uzunligi me’yordan oshib ketdi.');
    }
  }

  const fileName = params.sourceType === 'upload' ? clampStr(params.fileName || 'kitob.pdf', 180) : '';
  const fileSizeKb =
    params.sourceType === 'upload' ? Math.max(0, Math.round(Number(params.fileSizeKb) || 0)) : 0;

  try {
    if (params.existingBook) {
      await updateDoc(doc(db, 'library_books', id), {
        title,
        author,
        category: params.category,
        gradeLabel,
        subject,
        description,
        pdfUrl,
        pagesCount,
        chaptersSummary,
        quizQuestions,
        totalCopies,
        fileName,
        fileSizeKb,
        sourceType: params.sourceType,
        isPublished: params.isPublished,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'library_books', id), {
        id,
        title,
        author,
        category: params.category,
        gradeLabel,
        subject,
        description,
        pdfUrl,
        pagesCount,
        chaptersSummary,
        quizQuestions,
        totalCopies,
        reservedCount: 0,
        fileName,
        fileSizeKb,
        sourceType: params.sourceType,
        isPublished: params.isPublished,
        createdBy: params.admin.uid,
        createdByName: adminName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await writeAuditLog({
      actorId: params.admin.uid,
      actorName: adminName,
      actorRole: 'admin',
      action: params.existingBook
        ? 'E-Kutubxona kitobi tahrirlandi'
        : 'E-Kutubxonaga yangi PDF kitob qo‘shildi',
      entityType: 'library',
      entityId: id,
      details: `${title} (${subject}, ${gradeLabel}, PDF).`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `library_books/${id}`);
  }
}

export async function toggleLibraryBookPublishByAdmin(
  admin: UserAccount,
  book: LibraryBook,
  isPublished: boolean
): Promise<void> {
  const adminName = clampStr(`${admin.firstName} ${admin.lastName}`, 160);
  try {
    await updateDoc(doc(db, 'library_books', book.id), {
      isPublished,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      actorId: admin.uid,
      actorName: adminName,
      actorRole: 'admin',
      action: isPublished ? 'E-Kutubxona kitobi nashr etildi' : 'E-Kutubxona kitobi yashirildi',
      entityType: 'library',
      entityId: book.id,
      details: `${book.title} (${isPublished ? 'faol' : 'qoralama'}).`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `library_books/${book.id}`);
  }
}

export async function deleteLibraryBookByAdmin(
  admin: UserAccount,
  book: LibraryBook
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'library_books', book.id));
    await writeAuditLog({
      actorId: admin.uid,
      actorName: `${admin.firstName} ${admin.lastName}`,
      actorRole: 'admin',
      action: 'E-Kutubxona kitobi o‘chirildi',
      entityType: 'library',
      entityId: book.id,
      details: `${book.title} (${book.subject}) kutubxonadan o‘chirildi.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `library_books/${book.id}`);
  }
}

// ==========================================
// EXTRA SUPPORT / CONSULTATION BOOKING
// ==========================================

export async function createConsultationSlotByTeacher(params: {
  teacher: UserAccount;
  subject: string;
  date: string;
  startTime: string;
  endTime: string;
  room: string;
  topic: string;
  maxCapacity: number;
}): Promise<string> {
  const id = newId('consultation_slots');
  const teacherName = clampStr(`${params.teacher.firstName} ${params.teacher.lastName}`, 160);
  const subject = clampStr(params.subject, FIELD_LIMITS.subjectMax);
  const room = clampStr(params.room, FIELD_LIMITS.roomMax);
  const topic = clampStr(params.topic, 180);
  const startTime = clampStr(params.startTime, 10);
  const endTime = clampStr(params.endTime, 10);
  const maxCapacity = Math.max(1, Math.min(30, Math.round(Number(params.maxCapacity) || 5)));

  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(params.date)) {
    throw new Error('Sana noto‘g‘ri formatda (YYYY-MM-DD).');
  }
  if (!subject || !room || topic.length < 2) {
    throw new Error('Fan, xona va konsultatsiya mavzusini to‘liq kiriting.');
  }
  if (!startTime || !endTime) {
    throw new Error('Boshlanish va tugash vaqtini kiriting.');
  }

  const parsedDate = new Date(`${params.date}T12:00:00`);
  const jsDay = parsedDate.getDay(); // 0=Sun..6=Sat
  const dayOfWeek = jsDay === 0 ? 6 : jsDay;
  const dayLabel = DAYS_OF_WEEK.find((d) => d.value === dayOfWeek)?.label || 'Qo‘shimcha kun';

  const payload: Omit<ConsultationSlot, 'createdAt' | 'updatedAt'> & {
    createdAt: unknown;
    updatedAt: unknown;
  } = {
    id,
    teacherId: params.teacher.uid,
    teacherName,
    subject,
    dayOfWeek,
    dayLabel,
    date: params.date,
    startTime,
    endTime,
    room,
    topic,
    maxCapacity,
    bookedCount: 0,
    isPublished: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'consultation_slots', id), payload);
    await writeAuditLog({
      actorId: params.teacher.uid,
      actorName: teacherName,
      actorRole: params.teacher.role,
      action: 'Qo‘shimcha dars / konsultatsiya sloti e’lon qilindi',
      entityType: 'consultation',
      entityId: id,
      details: `${subject} · ${dayLabel} (${params.date}, ${startTime}–${endTime}), ${room}-xona (Max ${maxCapacity} o‘quvchi)`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `consultation_slots/${id}`);
  }
}

export async function deleteConsultationSlotByTeacher(
  teacher: UserAccount,
  slot: ConsultationSlot
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'consultation_slots', slot.id));
    await writeAuditLog({
      actorId: teacher.uid,
      actorName: `${teacher.firstName} ${teacher.lastName}`,
      actorRole: teacher.role,
      action: 'Konsultatsiya sloti o‘chirildi',
      entityType: 'consultation',
      entityId: slot.id,
      details: `${slot.subject} · ${slot.date} (${slot.startTime})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `consultation_slots/${slot.id}`);
  }
}

export async function bookConsultationSlotByStudent(params: {
  student: UserAccount;
  slotId: string;
}): Promise<void> {
  const classId = params.student.classId || '';
  const className = params.student.className || '';
  if (!classId || !className) {
    throw new Error('Qo‘shimcha darsga yozilish uchun sinf biriktirilgan bo‘lishi zarur.');
  }

  const bookingId = `${params.slotId}_${params.student.uid}`;
  const slotRef = doc(db, 'consultation_slots', params.slotId);
  const bookingRef = doc(db, 'consultation_bookings', bookingId);
  const studentName = clampStr(`${params.student.firstName} ${params.student.lastName}`, 160);

  try {
    await runTransaction(db, async (tx) => {
      const slotSnap = await tx.get(slotRef);
      if (!slotSnap.exists()) {
        throw new Error('Tanlangan konsultatsiya sloti topilmadi.');
      }
      const slot = slotSnap.data() as ConsultationSlot;
      if (!slot.isPublished) {
        throw new Error('Ushbu konsultatsiyaga yozilish yopilgan.');
      }
      const bookingSnap = await tx.get(bookingRef);
      if (bookingSnap.exists() && (bookingSnap.data() as ConsultationBooking).status === 'booked') {
        throw new Error('Siz ushbu konsultatsiyaga allaqachon yozilgansiz.');
      }
      if (slot.bookedCount >= slot.maxCapacity) {
        throw new Error(`Joylar to‘lgan (${slot.bookedCount}/${slot.maxCapacity}).`);
      }

      tx.update(slotRef, {
        bookedCount: slot.bookedCount + 1,
        updatedAt: serverTimestamp(),
      });

      if (bookingSnap.exists()) {
        tx.update(bookingRef, {
          status: 'booked',
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(bookingRef, {
          id: bookingId,
          slotId: slot.id,
          subject: slot.subject,
          teacherId: slot.teacherId,
          teacherName: slot.teacherName,
          dayLabel: slot.dayLabel,
          date: slot.date,
          startTime: slot.startTime,
          endTime: slot.endTime,
          room: slot.room,
          topic: slot.topic,
          studentId: params.student.uid,
          studentName,
          classId,
          className: clampStr(className, FIELD_LIMITS.classNameMax),
          status: 'booked',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });

    await writeAuditLog({
      actorId: params.student.uid,
      actorName: studentName,
      actorRole: 'student',
      action: 'Qo‘shimcha darsga yozildi',
      entityType: 'consultation',
      entityId: bookingId,
      studentId: params.student.uid,
      classId,
      details: `${studentName} qo‘shimcha darsga joy band qildi (${params.slotId}).`,
    });
  } catch (error) {
    if (error instanceof Error && !('code' in error)) throw error;
    handleFirestoreError(error, OperationType.WRITE, `consultation_bookings/${bookingId}`);
  }
}

export async function cancelConsultationBookingByStudent(params: {
  student: UserAccount;
  slotId: string;
}): Promise<void> {
  const bookingId = `${params.slotId}_${params.student.uid}`;
  const slotRef = doc(db, 'consultation_slots', params.slotId);
  const bookingRef = doc(db, 'consultation_bookings', bookingId);

  try {
    await runTransaction(db, async (tx) => {
      const slotSnap = await tx.get(slotRef);
      const bookingSnap = await tx.get(bookingRef);
      if (!slotSnap.exists() || !bookingSnap.exists()) {
        throw new Error('Band qilingan yozuv topilmadi.');
      }
      const slot = slotSnap.data() as ConsultationSlot;
      const booking = bookingSnap.data() as ConsultationBooking;
      if (booking.status !== 'booked') {
        throw new Error('Ushbu yozuv allaqachon bekor qilingan.');
      }

      tx.update(slotRef, {
        bookedCount: Math.max(0, slot.bookedCount - 1),
        updatedAt: serverTimestamp(),
      });
      tx.update(bookingRef, {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof Error && !('code' in error)) throw error;
    handleFirestoreError(error, OperationType.UPDATE, `consultation_bookings/${bookingId}`);
  }
}

// ==========================================
// «SINF HAYOTI» LENTASI (CLASS STORIES) & REACTIONS
// ==========================================

export async function createClassStoryByStaff(params: {
  author: UserAccount;
  classId: string;
  className: string;
  category: string;
  title: string;
  content: string;
  imageUrl?: string;
}): Promise<string> {
  const id = newId('class_stories');
  const authorName = clampStr(`${params.author.firstName} ${params.author.lastName}`, 160);
  const title = clampStr(params.title, 180);
  const content = clampStr(params.content, 2000);
  const category = clampStr(params.category || 'Sinf hayoti', 80);
  const imageUrl = (params.imageUrl || '').trim();

  if (title.length < 2 || content.length < 3) {
    throw new Error('Post sarlavhasi va matnini to‘liq kiriting.');
  }
  if (imageUrl && imageUrl.length > FIELD_LIMITS.imageUrlMax) {
    throw new Error('Rasm hajmi juda katta (max 300 KB).');
  }

  const payload: Record<string, unknown> = {
    id,
    classId: params.classId,
    className: clampStr(params.className, FIELD_LIMITS.classNameMax),
    authorId: params.author.uid,
    authorName,
    authorRole: params.author.role === 'admin' ? 'admin' : 'teacher',
    category,
    title,
    content,
    heartCount: 0,
    clapCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (imageUrl) payload.imageUrl = imageUrl;

  try {
    await setDoc(doc(db, 'class_stories', id), payload);
    await writeAuditLog({
      actorId: params.author.uid,
      actorName: authorName,
      actorRole: params.author.role,
      action: 'Sinf hayoti post e’lon qilindi',
      entityType: 'class_story',
      entityId: id,
      classId: params.classId,
      details: `${params.className} [${category}]: ${title}`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `class_stories/${id}`);
  }
}

export async function deleteClassStoryByStaff(
  actor: UserAccount,
  story: ClassStory
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'class_stories', story.id));
    await writeAuditLog({
      actorId: actor.uid,
      actorName: `${actor.firstName} ${actor.lastName}`,
      actorRole: actor.role,
      action: 'Sinf hayoti posti o‘chirildi',
      entityType: 'class_story',
      entityId: story.id,
      classId: story.classId,
      details: `${story.className}: ${story.title}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `class_stories/${story.id}`);
  }
}

export async function toggleClassStoryReaction(params: {
  user: UserAccount;
  story: ClassStory;
  reaction: ClassStoryReactionType;
}): Promise<void> {
  const reactionId = `${params.story.id}_${params.user.uid}`;
  const storyRef = doc(db, 'class_stories', params.story.id);
  const reactionRef = doc(db, 'class_story_reactions', reactionId);
  const userName = clampStr(`${params.user.firstName} ${params.user.lastName}`, 160);

  try {
    await runTransaction(db, async (tx) => {
      const storySnap = await tx.get(storyRef);
      if (!storySnap.exists()) {
        throw new Error('Post topilmadi.');
      }
      const storyData = storySnap.data() as ClassStory;
      const reactionSnap = await tx.get(reactionRef);
      const prevHeart = reactionSnap.exists()
        ? Boolean((reactionSnap.data() as ClassStoryReaction).heart)
        : false;
      const prevClap = reactionSnap.exists()
        ? Boolean((reactionSnap.data() as ClassStoryReaction).clap)
        : false;

      const nextHeart = params.reaction === 'heart' ? !prevHeart : prevHeart;
      const nextClap = params.reaction === 'clap' ? !prevClap : prevClap;
      const deltaHeart = (nextHeart ? 1 : 0) - (prevHeart ? 1 : 0);
      const deltaClap = (nextClap ? 1 : 0) - (prevClap ? 1 : 0);

      tx.update(storyRef, {
        heartCount: Math.max(0, (storyData.heartCount || 0) + deltaHeart),
        clapCount: Math.max(0, (storyData.clapCount || 0) + deltaClap),
        updatedAt: serverTimestamp(),
      });

      if (reactionSnap.exists()) {
        tx.update(reactionRef, {
          heart: nextHeart,
          clap: nextClap,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(reactionRef, {
          id: reactionId,
          storyId: storyData.id,
          classId: storyData.classId,
          userId: params.user.uid,
          userName,
          userRole: params.user.role,
          heart: nextHeart,
          clap: nextClap,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (error instanceof Error && !('code' in error)) throw error;
    handleFirestoreError(error, OperationType.WRITE, `class_story_reactions/${reactionId}`);
  }
}

// ==========================================
// SINF CHATI, SINF RAHBARI CHATI & READ HOLATI
// ==========================================

export async function sendClassChatMessage(params: {
  sender: UserAccount;
  classId: string;
  className: string;
  text: string;
  replyTo?: { id: string; senderName: string; text: string } | null;
}): Promise<string> {
  const id = newId('class_chat_messages');
  const text = clampStr(params.text, 1500);
  if (!text) {
    throw new Error('Xabar matnini kiriting.');
  }
  const senderName = clampStr(`${params.sender.firstName} ${params.sender.lastName}`, 160) || 'Foydalanuvchi';
  const className = clampStr(params.className || 'Sinf', FIELD_LIMITS.classNameMax);
  const senderRole: 'student' | 'teacher' | 'admin' =
    params.sender.role === 'admin'
      ? 'admin'
      : params.sender.role === 'teacher'
        ? 'teacher'
        : 'student';

  const payload: Record<string, unknown> = {
    id,
    classId: params.classId,
    className,
    senderId: params.sender.uid,
    senderName,
    senderRole,
    text,
    createdAt: serverTimestamp(),
  };

  if (params.replyTo?.id) {
    const replySender = clampStr(params.replyTo.senderName || 'Foydalanuvchi', 160);
    const replyPreview = clampStr(params.replyTo.text || '', 200);
    if (replySender && replyPreview) {
      payload.replyToId = params.replyTo.id;
      payload.replyToSenderName = replySender;
      payload.replyToPreview = replyPreview;
    }
  }

  try {
    await setDoc(doc(db, 'class_chat_messages', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `class_chat_messages/${id}`);
  }
}

export async function deleteClassChatMessage(msg: ClassChatMessage): Promise<void> {
  try {
    await deleteDoc(doc(db, 'class_chat_messages', msg.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `class_chat_messages/${msg.id}`);
  }
}

export async function sendHomeroomChatMessage(params: {
  sender: UserAccount;
  classId: string;
  className: string;
  studentId: string;
  studentName: string;
  teacherId: string;
  teacherName: string;
  text: string;
  replyTo?: { id: string; senderName: string; text: string } | null;
}): Promise<string> {
  const id = newId('homeroom_chat_messages');
  const text = clampStr(params.text, 1500);
  if (!text) {
    throw new Error('Xabar matnini kiriting.');
  }
  const senderName = clampStr(`${params.sender.firstName} ${params.sender.lastName}`, 160) || 'Foydalanuvchi';
  const className = clampStr(params.className || 'Sinf', FIELD_LIMITS.classNameMax);
  const studentName = clampStr(params.studentName || 'O‘quvchi', 160);
  const teacherName = clampStr(params.teacherName || 'Sinf rahbari', 160);
  const senderRole: 'student' | 'teacher' = params.sender.role === 'teacher' ? 'teacher' : 'student';

  const payload: Record<string, unknown> = {
    id,
    classId: params.classId,
    className,
    studentId: params.studentId,
    studentName,
    teacherId: params.teacherId,
    teacherName,
    senderId: params.sender.uid,
    senderName,
    senderRole,
    text,
    createdAt: serverTimestamp(),
  };

  if (params.replyTo?.id) {
    const replySender = clampStr(params.replyTo.senderName || 'Foydalanuvchi', 160);
    const replyPreview = clampStr(params.replyTo.text || '', 200);
    if (replySender && replyPreview) {
      payload.replyToId = params.replyTo.id;
      payload.replyToSenderName = replySender;
      payload.replyToPreview = replyPreview;
    }
  }

  try {
    await setDoc(doc(db, 'homeroom_chat_messages', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `homeroom_chat_messages/${id}`);
  }
}

export async function deleteHomeroomChatMessage(msg: HomeroomChatMessage): Promise<void> {
  try {
    await deleteDoc(doc(db, 'homeroom_chat_messages', msg.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `homeroom_chat_messages/${msg.id}`);
  }
}

export async function markChatChannelRead(params: {
  userId: string;
  channelKey: string;
}): Promise<void> {
  const cleanChannelKey = params.channelKey
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 80);
  if (!params.userId || !cleanChannelKey) return;
  const stateId = `${params.userId}_${cleanChannelKey}`;
  if (stateId.length > 128) return;

  try {
    await setDoc(doc(db, 'chat_read_states', stateId), {
      id: stateId,
      userId: params.userId,
      channelKey: cleanChannelKey,
      lastReadAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `chat_read_states/${stateId}`);
  }
}

// ==========================================
// TEACHER LESSON PLANS (DARS ISHLANMASI)
// ==========================================

export async function saveLessonPlanByTeacher(params: {
  teacher: UserAccount;
  existingId?: string;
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
}): Promise<string> {
  const id = params.existingId || newId('lesson_plans');
  const teacherName = clampStr(`${params.teacher.firstName} ${params.teacher.lastName}`, 160) || 'O‘qituvchi';
  const className = clampStr(params.className || 'Sinf', FIELD_LIMITS.classNameMax);
  const subject = clampStr(params.subject, FIELD_LIMITS.subjectMax);
  const topic = clampStr(params.topic, 220);
  const lessonType = clampStr(params.lessonType, 100);
  const objectives = clampStr(params.objectives || '', 1000);
  const equipment = clampStr(params.equipment || '', 400);
  const methods = params.methods
    .map((m) => clampStr(m, 60))
    .filter(Boolean)
    .slice(0, 12);

  if (topic.length < 2) {
    throw new Error('Dars mavzusi kamida 2 ta belgidan iborat bo‘lishi kerak.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(params.date)) {
    throw new Error('Dars sanasi YYYY-MM-DD formatida bo‘lishi kerak.');
  }
  if (params.stages.length !== 6) {
    throw new Error('Rasmiy dars ishlanmasi 6 ta bosqichdan iborat bo‘lishi shart.');
  }

  const sanitizedStages: LessonPlanStage[] = params.stages.map((st, idx) => ({
    stageOrder: idx + 1,
    title: clampStr(st.title || `${idx + 1}-bosqich`, 120),
    durationMinutes: Math.max(1, Math.min(45, Number(st.durationMinutes) || 5)),
    teacherActivity: clampStr(st.teacherActivity || '', 500),
    studentActivity: clampStr(st.studentActivity || '', 500),
    methodNote: clampStr(st.methodNote || '', 180),
  }));

  try {
    if (params.existingId) {
      await updateDoc(doc(db, 'lesson_plans', id), {
        classId: params.classId,
        className,
        subject,
        date: params.date,
        topic,
        lessonType,
        methods,
        objectives,
        equipment,
        stages: sanitizedStages,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'lesson_plans', id), {
        id,
        teacherId: params.teacher.uid,
        teacherName,
        classId: params.classId,
        className,
        subject,
        date: params.date,
        topic,
        lessonType,
        methods,
        objectives,
        equipment,
        stages: sanitizedStages,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await writeAuditLog({
      actorId: params.teacher.uid,
      actorName: teacherName,
      actorRole: params.teacher.role,
      action: params.existingId ? 'Dars ishlanmasi yangilandi' : 'Yangi dars ishlanmasi yaratildi',
      entityType: 'lesson_plan',
      entityId: id,
      classId: params.classId,
      details: `${className} · ${subject}: ${topic} (${params.date})`,
    });

    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `lesson_plans/${id}`);
  }
}

export async function deleteLessonPlanByTeacher(
  teacher: UserAccount,
  plan: LessonPlan
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'lesson_plans', plan.id));
    await writeAuditLog({
      actorId: teacher.uid,
      actorName: `${teacher.firstName} ${teacher.lastName}`,
      actorRole: teacher.role,
      action: 'Dars ishlanmasi o‘chirildi',
      entityType: 'lesson_plan',
      entityId: plan.id,
      classId: plan.classId,
      details: `${plan.className} · ${plan.subject}: ${plan.topic}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `lesson_plans/${plan.id}`);
  }
}

// ==========================================
// DAILY QUESTION (KUN SAVOLI +5 IDUM COIN)
// ==========================================

export async function submitDailyQuestionAnswerByStudent(params: {
  student: UserAccount;
  date: string;
  questionId: string;
  subject: string;
  selectedIndex: number;
  correctIndex: number;
}): Promise<{ id: string; isCorrect: boolean; coinsEarned: number }> {
  const classId = params.student.classId || '';
  const className = clampStr(params.student.className || 'Sinf', FIELD_LIMITS.classNameMax);
  if (!classId) {
    throw new Error('Sizning sinfingiz belgilanmagan. Administratorga murojaat qiling.');
  }
  const id = `${params.date}_${params.student.uid}`;
  const isCorrect = params.selectedIndex === params.correctIndex;
  const coinsEarned = isCorrect ? 5 : 0;
  const studentName = clampStr(`${params.student.firstName} ${params.student.lastName}`, 160);

  try {
    const existingSnap = await getDoc(doc(db, 'daily_question_answers', id));
    if (existingSnap.exists()) {
      const existing = existingSnap.data() as DailyQuestionAnswer;
      return {
        id: existing.id,
        isCorrect: existing.isCorrect,
        coinsEarned: existing.coinsEarned,
      };
    }

    await setDoc(doc(db, 'daily_question_answers', id), {
      id,
      date: params.date,
      questionId: clampStr(params.questionId, 80),
      subject: clampStr(params.subject, FIELD_LIMITS.subjectMax),
      studentId: params.student.uid,
      studentName,
      classId,
      className,
      selectedIndex: params.selectedIndex,
      isCorrect,
      coinsEarned,
      createdAt: serverTimestamp(),
    });

    await writeAuditLog({
      actorId: params.student.uid,
      actorName: studentName,
      actorRole: 'student',
      action: isCorrect ? 'Kun savoliga to‘g‘ri javob (+5 Coin)' : 'Kun savoliga javob berildi',
      entityType: 'daily_question',
      entityId: id,
      studentId: params.student.uid,
      classId,
      details: `${params.date} · ${params.subject} · ${isCorrect ? '+5 IDUM Coin' : 'Noto‘g‘ri javob'}`,
    });

    return { id, isCorrect, coinsEarned };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `daily_question_answers/${id}`);
  }
}

// ==========================================
// MILLIY SERTIFIKAT SIMULATOR
// ==========================================

export async function submitMilliySertifikatAttempt(params: {
  student: UserAccount;
  subject: MilliySertifikatSubject;
  correctCount: number;
  totalQuestions: number;
  percentage: number;
  estimatedScore: number;
  gradeLevel: string;
  durationSeconds: number;
}): Promise<string> {
  const id = newId('certificate_attempts');
  const classId = params.student.classId || '';
  const className = clampStr(params.student.className || 'Sinf', FIELD_LIMITS.classNameMax);
  if (!classId) {
    throw new Error('Sizning sinfingiz belgilanmagan.');
  }
  const studentName = clampStr(`${params.student.firstName} ${params.student.lastName}`, 160);

  try {
    await setDoc(doc(db, 'certificate_attempts', id), {
      id,
      studentId: params.student.uid,
      studentName,
      classId,
      className,
      subject: params.subject,
      correctCount: Math.max(0, Math.min(params.totalQuestions, params.correctCount)),
      totalQuestions: Math.max(1, Math.min(50, params.totalQuestions)),
      percentage: Math.max(0, Math.min(100, Math.round(params.percentage))),
      estimatedScore: Math.max(0, Math.min(100, Math.round(params.estimatedScore))),
      gradeLevel: clampStr(params.gradeLevel, 40),
      durationSeconds: Math.max(0, Math.min(14400, Math.round(params.durationSeconds))),
      createdAt: serverTimestamp(),
    });

    await writeAuditLog({
      actorId: params.student.uid,
      actorName: studentName,
      actorRole: 'student',
      action: `Milliy sertifikat simulyatori: ${params.subject}`,
      entityType: 'milliy_sertifikat',
      entityId: id,
      studentId: params.student.uid,
      classId,
      details: `${params.subject} · ${params.correctCount}/${params.totalQuestions} (${params.estimatedScore} ball · ${params.gradeLevel})`,
    });

    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `certificate_attempts/${id}`);
  }
}

// ==========================================
// STUDENT MENTORING CENTER (YORDAM MARKAZI)
// ==========================================

export async function createMentorRequestByStudent(params: {
  student: UserAccount;
  subject: string;
  title: string;
  description: string;
}): Promise<string> {
  const classId = params.student.classId || '';
  const className = clampStr(params.student.className || 'Sinf', FIELD_LIMITS.classNameMax);
  if (!classId) {
    throw new Error('Sizning sinfingiz belgilanmagan.');
  }
  const title = clampStr(params.title, 180);
  const description = clampStr(params.description, 2000);
  if (title.length < 3) {
    throw new Error('Savol sarlavhasi kamida 3 ta belgidan iborat bo‘lishi kerak.');
  }
  if (description.length < 5) {
    throw new Error('Savol tafsilotini kamida 5 ta belgi bilan yozing.');
  }

  const id = newId('mentor_requests');
  const requesterName = clampStr(`${params.student.firstName} ${params.student.lastName}`, 160);
  const subject = clampStr(params.subject || 'Matematika', FIELD_LIMITS.subjectMax);

  try {
    await setDoc(doc(db, 'mentor_requests', id), {
      id,
      requesterId: params.student.uid,
      requesterName,
      requesterClassId: classId,
      requesterClassName: className,
      subject,
      title,
      description,
      status: 'open',
      answersCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await writeAuditLog({
      actorId: params.student.uid,
      actorName: requesterName,
      actorRole: 'student',
      action: 'Yordam markaziga savol joylandi',
      entityType: 'mentoring',
      entityId: id,
      studentId: params.student.uid,
      classId,
      details: `${subject}: ${title}`,
    });

    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `mentor_requests/${id}`);
  }
}

export async function submitMentorAnswerByStudent(params: {
  mentor: UserAccount;
  request: MentorRequest;
  content: string;
}): Promise<string> {
  if (params.mentor.uid === params.request.requesterId) {
    throw new Error('O‘zingizning savolingizga o‘zingiz mentor javobini yubora olmaysiz.');
  }
  if (params.request.status === 'resolved') {
    throw new Error('Bu savol allaqachon hal qilingan.');
  }
  const content = clampStr(params.content, 2500);
  if (content.length < 5) {
    throw new Error('Tushuntirish matni kamida 5 ta belgidan iborat bo‘lishi kerak.');
  }

  const answerId = newId('mentor_answers');
  const mentorName = clampStr(`${params.mentor.firstName} ${params.mentor.lastName}`, 160);
  const mentorClassName = clampStr(params.mentor.className || 'Sinf', FIELD_LIMITS.classNameMax);

  try {
    const reqRef = doc(db, 'mentor_requests', params.request.id);
    const reqSnap = await getDoc(reqRef);
    const currentAnswersCount = reqSnap.exists()
      ? Number((reqSnap.data() as MentorRequest).answersCount || 0)
      : params.request.answersCount || 0;

    const batch = writeBatch(db);
    batch.set(doc(db, 'mentor_answers', answerId), {
      id: answerId,
      requestId: params.request.id,
      requesterId: params.request.requesterId,
      mentorId: params.mentor.uid,
      mentorName,
      mentorClassName,
      content,
      isAccepted: false,
      coinsAwarded: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.update(reqRef, {
      status: 'answered',
      answersCount: currentAnswersCount + 1,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    await writeAuditLog({
      actorId: params.mentor.uid,
      actorName: mentorName,
      actorRole: 'student',
      action: 'Mentorlik yordami yuborildi',
      entityType: 'mentoring',
      entityId: answerId,
      studentId: params.mentor.uid,
      classId: params.mentor.classId || '',
      details: `${params.request.title} savoliga yordam javobi yozildi.`,
    });

    return answerId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `mentor_answers/${answerId}`);
  }
}

export async function acceptMentorAnswerByRequester(params: {
  requester: UserAccount;
  request: MentorRequest;
  answer: MentorAnswer;
}): Promise<void> {
  if (params.requester.uid !== params.request.requesterId) {
    throw new Error('Faqat savol muallifi foydali javobni tasdiqlay oladi.');
  }
  if (params.request.status === 'resolved' || params.answer.isAccepted) {
    throw new Error('Ushbu savol bo‘yicha foydali javob allaqachon tasdiqlangan.');
  }
  if (params.answer.mentorId === params.requester.uid) {
    throw new Error('O‘zingizga Coin bera olmaysiz.');
  }

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'mentor_answers', params.answer.id), {
      isAccepted: true,
      coinsAwarded: 10,
      updatedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'mentor_requests', params.request.id), {
      status: 'resolved',
      acceptedAnswerId: params.answer.id,
      acceptedMentorId: params.answer.mentorId,
      acceptedMentorName: clampStr(params.answer.mentorName, 160),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    await writeAuditLog({
      actorId: params.requester.uid,
      actorName: `${params.requester.firstName} ${params.requester.lastName}`,
      actorRole: 'student',
      action: 'Mentor javobi tasdiqlandi (+10 Coin)',
      entityType: 'mentoring',
      entityId: params.answer.id,
      studentId: params.answer.mentorId,
      classId: params.request.requesterClassId,
      details: `${params.answer.mentorName} ga "${params.request.title}" bo‘yicha +10 IDUM Coin va "Mentor" nishoni berildi.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `mentor_answers/${params.answer.id}`);
  }
}

export async function deleteMentorRequest(request: MentorRequest): Promise<void> {
  try {
    await deleteDoc(doc(db, 'mentor_requests', request.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `mentor_requests/${request.id}`);
  }
}

export interface HomepagePublicData {
  stats: {
    studentsCount: number | null;
    teachersCount: number | null;
    classesCount: number | null;
  };
  news: SchoolNews[];
  events: SchoolEvent[];
}

export async function fetchHomepagePublicData(): Promise<HomepagePublicData> {
  const [statsRes, classesRes, newsRes, eventsRes] = await Promise.allSettled([
    getDoc(doc(db, 'public_stats', 'summary')),
    getDocs(query(collection(db, 'public_classes'), where('isActive', '==', true), limit(100))),
    getDocs(query(collection(db, 'school_news'), where('isPublished', '==', true), limit(12))),
    getDocs(query(collection(db, 'events'), where('isPublished', '==', true), limit(8))),
  ]);

  let studentsCount: number | null = null;
  let teachersCount: number | null = null;
  let classesCount: number | null = null;

  if (statsRes.status === 'fulfilled' && statsRes.value.exists()) {
    const data = statsRes.value.data() as PublicStats;
    if (typeof data.studentsCount === 'number' && data.studentsCount >= 0) {
      studentsCount = data.studentsCount;
    }
    if (typeof data.teachersCount === 'number' && data.teachersCount >= 0) {
      teachersCount = data.teachersCount;
    }
    if (typeof data.classesCount === 'number' && data.classesCount >= 0) {
      classesCount = data.classesCount;
    }
  }

  if (classesCount === null && classesRes.status === 'fulfilled' && classesRes.value.size > 0) {
    classesCount = classesRes.value.size;
  }

  let news: SchoolNews[] = [];
  if (newsRes.status === 'fulfilled') {
    news = newsRes.value.docs
      .map((d) => d.data() as SchoolNews)
      .filter((item) => item.isPublished)
      .sort((a, b) => {
        const dateCmp = (b.publishedDate || '').localeCompare(a.publishedDate || '');
        if (dateCmp !== 0) return dateCmp;
        const aMs = a.createdAt && typeof a.createdAt.toMillis === 'function' ? a.createdAt.toMillis() : 0;
        const bMs = b.createdAt && typeof b.createdAt.toMillis === 'function' ? b.createdAt.toMillis() : 0;
        return bMs - aMs;
      })
      .slice(0, 6);
  }

  let events: SchoolEvent[] = [];
  if (eventsRes.status === 'fulfilled') {
    events = eventsRes.value.docs
      .map((d) => d.data() as SchoolEvent)
      .filter((ev) => ev.isPublished)
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
      .slice(0, 4);
  }

  return {
    stats: {
      studentsCount,
      teachersCount,
      classesCount,
    },
    news,
    events,
  };
}

export async function syncPublicSchoolStatsIfChanged(params: {
  studentsCount: number;
  teachersCount: number;
  classesCount: number;
}): Promise<void> {
  const studentsCount = Math.max(0, Math.min(100000, Math.round(params.studentsCount)));
  const teachersCount = Math.max(0, Math.min(10000, Math.round(params.teachersCount)));
  const classesCount = Math.max(0, Math.min(1000, Math.round(params.classesCount)));

  const statsRef = doc(db, 'public_stats', 'summary');
  try {
    const existingSnap = await getDoc(statsRef);
    if (existingSnap.exists()) {
      const prev = existingSnap.data() as PublicStats;
      if (
        prev.studentsCount === studentsCount &&
        prev.teachersCount === teachersCount &&
        prev.classesCount === classesCount
      ) {
        return;
      }
    }
    await setDoc(statsRef, {
      id: 'summary',
      studentsCount,
      teachersCount,
      classesCount,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'public_stats/summary');
  }
}

// ==========================================
// MENTOR AI PER-USER PRIVATE CHAT & API
// ==========================================

export interface MentorAiStudentContext {
  firstName?: string;
  className?: string;
  preparingSubjects?: string;
  targetUniversity?: string;
  careerInterests?: string;
  weakSubjects?: string[];
  strongSubjects?: string[];
  recentTopics?: string[];
}

export interface StudentAcademicSnapshot {
  averageScore: number;
  weakSubjects: string[];
  strongSubjects: string[];
}

export async function fetchStudentAcademicSnapshot(
  uid: string
): Promise<StudentAcademicSnapshot | null> {
  if (!uid) return null;
  try {
    let data: StudentRanking | null = null;
    const directSnap = await getDoc(doc(db, 'student_rankings', uid));
    if (directSnap.exists()) {
      data = directSnap.data() as StudentRanking;
    } else {
      const q = query(
        collection(db, 'student_rankings'),
        where('studentId', '==', uid),
        limit(1)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        data = snap.docs[0].data() as StudentRanking;
      }
    }
    if (!data || data.isActive === false) return null;
    const stats = data.subjectStats || {};
    const entries = Object.entries(stats);
    const weakSubjects = entries
      .filter(([, s]) => s && typeof s.avg === 'number' && s.count > 0 && s.avg < 4)
      .sort((a, b) => a[1].avg - b[1].avg)
      .map(([subj]) => subj)
      .slice(0, 5);
    const strongSubjects = entries
      .filter(([, s]) => s && typeof s.avg === 'number' && s.count > 0 && s.avg >= 4.4)
      .sort((a, b) => b[1].avg - a[1].avg)
      .map(([subj]) => subj)
      .slice(0, 5);
    return {
      averageScore: typeof data.averageScore === 'number' ? data.averageScore : 0,
      weakSubjects,
      strongSubjects,
    };
  } catch {
    return null;
  }
}

export async function fetchMentorAiMessages(uid: string): Promise<MentorAiMessage[]> {
  if (!uid) return [];
  try {
    const q = query(
      collection(db, 'users', uid, 'mentor_ai_messages'),
      orderBy('createdAt', 'desc'),
      limit(180)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as MentorAiMessage).reverse();
  } catch (error) {
    console.warn('Mentor AI history load fallback:', error);
    return [];
  }
}

export async function saveMentorAiMessage(
  uid: string,
  params: {
    role: 'user' | 'assistant';
    text: string;
    subject?: string;
    sessionId?: string;
    sessionTitle?: string;
    mode?: MentorModeId;
  }
): Promise<MentorAiMessage> {
  const id = newId('mentor_ai_messages');
  const text = clampStr(params.text, 6000);
  const subject = params.subject ? clampStr(params.subject, 80) : undefined;
  const sessionId =
    params.sessionId && /^[a-zA-Z0-9_-]{1,80}$/.test(params.sessionId)
      ? params.sessionId
      : undefined;
  const sessionTitle = params.sessionTitle ? clampStr(params.sessionTitle, 120) : undefined;
  const mode = params.mode;

  const payload: Record<string, unknown> = {
    id,
    uid,
    role: params.role,
    text,
    createdAt: serverTimestamp(),
  };
  if (subject) payload.subject = subject;
  if (sessionId) payload.sessionId = sessionId;
  if (sessionTitle) payload.sessionTitle = sessionTitle;
  if (mode) payload.mode = mode;

  try {
    await setDoc(doc(db, 'users', uid, 'mentor_ai_messages', id), payload);
    return {
      id,
      uid,
      role: params.role,
      text,
      subject,
      sessionId,
      sessionTitle,
      mode,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/mentor_ai_messages/${id}`);
  }
}

export async function deleteMentorAiSession(uid: string, sessionId: string): Promise<void> {
  if (!uid || !sessionId) return;
  try {
    const q = query(
      collection(db, 'users', uid, 'mentor_ai_messages'),
      where('sessionId', '==', sessionId),
      limit(180)
    );
    const snap = await getDocs(q);
    if (snap.empty) return;
    const CHUNK = 350;
    for (let i = 0; i < snap.docs.length; i += CHUNK) {
      const batch = writeBatch(db);
      snap.docs.slice(i, i + CHUNK).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/mentor_ai_messages`);
  }
}

export async function clearMentorAiMessages(uid: string): Promise<void> {
  if (!uid) return;
  try {
    const snap = await getDocs(collection(db, 'users', uid, 'mentor_ai_messages'));
    if (snap.empty) return;
    const CHUNK = 350;
    for (let i = 0; i < snap.docs.length; i += CHUNK) {
      const batch = writeBatch(db);
      snap.docs.slice(i, i + CHUNK).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/mentor_ai_messages`);
  }
}

async function buildMentorAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (auth.currentUser) {
    try {
      const idToken = await auth.currentUser.getIdToken();
      if (idToken) {
        headers.Authorization = `Bearer ${idToken}`;
      }
    } catch {
      // Proceed without token if unavailable
    }
  }
  return headers;
}

const MENTOR_AI_TIMEOUT_MS = 30000;

export interface MentorAiApiParams {
  messages: Array<{ role: 'user' | 'assistant'; text: string }>;
  language?: 'uz' | 'ru' | 'en';
  userRole?: string;
  subjectHint?: string;
  mode?: MentorModeId;
  studentContext?: MentorAiStudentContext;
  signal?: AbortSignal;
  timeoutMs?: number;
}

function createTimedSignal(externalSignal?: AbortSignal, timeoutMs = MENTOR_AI_TIMEOUT_MS) {
  const controller = new AbortController();
  let timedOut = false;
  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, Math.max(500, timeoutMs));

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    wasTimedOut: () => timedOut,
    cleanup: () => {
      window.clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    },
  };
}

function getFriendlyNetworkError(lang: 'uz' | 'ru' | 'en' = 'uz'): string {
  if (lang === 'ru') return 'Возникла проблема с подключением. Попробуйте ещё раз.';
  if (lang === 'en') return 'Connection problem occurred. Please try again.';
  return 'Ulanishda muammo yuz berdi. Qayta urinib ko‘ring.';
}

function getTimeoutError(lang: 'uz' | 'ru' | 'en' = 'uz'): string {
  if (lang === 'ru') return 'Превышено время ожидания (30 секунд). Попробуйте ещё раз.';
  if (lang === 'en') return 'Request timed out after 30 seconds. Please try again.';
  return 'So‘rov 30 soniyadan oshib ketdi. Ulanishda muammo yuz berdi, qayta urinib ko‘ring.';
}

function getOfflineError(lang: 'uz' | 'ru' | 'en' = 'uz'): string {
  if (lang === 'ru') return 'Нет подключения к интернету. Проверьте сеть и попробуйте снова.';
  if (lang === 'en') return 'No internet connection. Please check your network and try again.';
  return 'Internet aloqasi uzilgan. Tarmoqni tekshirib, qayta urinib ko‘ring.';
}

export async function askMentorAiApi(params: MentorAiApiParams): Promise<string> {
  const lang = params.language || 'uz';
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error(getOfflineError(lang));
  }

  const headers = await buildMentorAuthHeaders();
  const timed = createTimedSignal(params.signal, params.timeoutMs ?? MENTOR_AI_TIMEOUT_MS);

  try {
    const response = await fetch('/api/mentor-ai', {
      method: 'POST',
      headers,
      signal: timed.signal,
      body: JSON.stringify({
        messages: params.messages.slice(-26),
        language: lang,
        userRole: params.userRole,
        subjectHint: params.subjectHint,
        mode: params.mode || 'free',
        studentContext: params.studentContext,
      }),
    });

    const data = (await response.json().catch(() => null)) as { reply?: string; error?: string } | null;
    if (!response.ok) {
      throw new Error(data?.error || getFriendlyNetworkError(lang));
    }
    if (!data?.reply) {
      throw new Error(getFriendlyNetworkError(lang));
    }
    return data.reply;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      if (params.signal?.aborted && !timed.wasTimedOut()) {
        throw err;
      }
      throw new Error(timed.wasTimedOut() ? getTimeoutError(lang) : getFriendlyNetworkError(lang));
    }
    if (err instanceof TypeError) {
      throw new Error(
        typeof navigator !== 'undefined' && navigator.onLine === false
          ? getOfflineError(lang)
          : getFriendlyNetworkError(lang)
      );
    }
    throw err instanceof Error ? err : new Error(getFriendlyNetworkError(lang));
  } finally {
    timed.cleanup();
  }
}

export async function streamMentorAiApi(
  params: MentorAiApiParams,
  onDelta: (accumulatedText: string) => void
): Promise<string> {
  const lang = params.language || 'uz';
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error(getOfflineError(lang));
  }

  const totalTimeout = params.timeoutMs ?? MENTOR_AI_TIMEOUT_MS;
  const deadline = Date.now() + totalTimeout;
  const headers = await buildMentorAuthHeaders();
  const timed = createTimedSignal(params.signal, totalTimeout);
  const payload = JSON.stringify({
    messages: params.messages.slice(-26),
    language: lang,
    userRole: params.userRole,
    subjectHint: params.subjectHint,
    mode: params.mode || 'free',
    studentContext: params.studentContext,
  });

  try {
    const response = await fetch('/api/mentor-ai/stream', {
      method: 'POST',
      headers,
      signal: timed.signal,
      body: payload,
    });

    const contentType = response.headers.get('content-type') || '';
    if (!response.ok) {
      const errJson = (await response.json().catch(() => null)) as { error?: string } | null;
      throw new Error(errJson?.error || getFriendlyNetworkError(lang));
    }

    if (!contentType.includes('text/event-stream') || !response.body) {
      timed.cleanup();
      const remaining = deadline - Date.now();
      if (remaining < 1000) {
        throw new Error(getTimeoutError(lang));
      }
      return askMentorAiApi({ ...params, timeoutMs: remaining });
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let accumulated = '';
    let streamErrorMessage: string | null = null;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith(':')) continue;
        if (!trimmed.startsWith('data:')) continue;
        const jsonStr = trimmed.slice(5).trim();
        if (!jsonStr) continue;
        let eventData: { delta?: string; done?: boolean; error?: string };
        try {
          eventData = JSON.parse(jsonStr) as { delta?: string; done?: boolean; error?: string };
        } catch {
          continue;
        }
        if (eventData.error) {
          streamErrorMessage = eventData.error;
          break;
        }
        if (eventData.delta) {
          accumulated += eventData.delta;
          onDelta(accumulated);
        }
      }

      if (streamErrorMessage) {
        throw new Error(streamErrorMessage);
      }
    }

    const finalText = accumulated.trim();
    if (!finalText) {
      timed.cleanup();
      const remaining = deadline - Date.now();
      if (remaining < 1000) {
        throw new Error(getTimeoutError(lang));
      }
      const fallbackReply = await askMentorAiApi({ ...params, timeoutMs: remaining });
      onDelta(fallbackReply);
      return fallbackReply;
    }
    return finalText;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      if (params.signal?.aborted && !timed.wasTimedOut()) {
        throw err;
      }
      throw new Error(timed.wasTimedOut() ? getTimeoutError(lang) : getFriendlyNetworkError(lang));
    }
    if (err instanceof TypeError) {
      throw new Error(
        typeof navigator !== 'undefined' && navigator.onLine === false
          ? getOfflineError(lang)
          : getFriendlyNetworkError(lang)
      );
    }
    throw err instanceof Error ? err : new Error(getFriendlyNetworkError(lang));
  } finally {
    timed.cleanup();
  }
}

// ==========================================
// TELEGRAM CHANNEL FEED & FIRESTORE CACHE SYNC
// ==========================================

export const TELEGRAM_CHANNEL_HANDLE = '@chilonzor131_IDUMhayoti';
export const TELEGRAM_CHANNEL_URL = 'https://t.me/chilonzor131_IDUMhayoti';

const TELEGRAM_CLIENT_CACHE_KEY = '131_idum_tg_feed_v1';
const TELEGRAM_CLIENT_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export interface TelegramFeedResponse {
  posts: TelegramPostItem[];
  hasMore: boolean;
  nextBefore: string | null;
  stale: boolean;
  channelUrl: string;
  source: string;
  error?: boolean;
}

const MONTH_NAMES: Record<'uz' | 'ru' | 'en', string[]> = {
  uz: [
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
  ],
  ru: [
    'января',
    'февраля',
    'марта',
    'апреля',
    'мая',
    'июня',
    'июля',
    'августа',
    'сентября',
    'октября',
    'ноября',
    'декабря',
  ],
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
};

export function formatLocalizedNewsDate(
  isoDate: string,
  lang: 'uz' | 'ru' | 'en' = 'uz'
): string {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) {
    return isoDate.slice(0, 10);
  }
  const day = d.getDate();
  const month = MONTH_NAMES[lang]?.[d.getMonth()] || MONTH_NAMES.uz[d.getMonth()];
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

function readLocalTelegramCache(): TelegramPostItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(TELEGRAM_CLIENT_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { savedAt: number; posts: TelegramPostItem[] };
    if (
      parsed &&
      Array.isArray(parsed.posts) &&
      Date.now() - Number(parsed.savedAt || 0) < TELEGRAM_CLIENT_CACHE_TTL_MS
    ) {
      return parsed.posts;
    }
  } catch {
    // Ignore malformed localStorage cache
  }
  return [];
}

function writeLocalTelegramCache(posts: TelegramPostItem[]): void {
  if (typeof window === 'undefined' || posts.length === 0) return;
  try {
    window.localStorage.setItem(
      TELEGRAM_CLIENT_CACHE_KEY,
      JSON.stringify({ savedAt: Date.now(), posts: posts.slice(0, 36) })
    );
  } catch {
    // Ignore quota limits
  }
}

export async function fetchFirestoreCachedTelegramPosts(
  maxDocs = 40
): Promise<TelegramPostItem[]> {
  try {
    const q = query(
      collection(db, 'telegram_posts'),
      where('isPublished', '==', true),
      limit(maxDocs)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: String(data.id || d.id),
          url: String(data.url || `${TELEGRAM_CHANNEL_URL}/${d.id}`),
          datetime: String(data.datetime || ''),
          text: String(data.text || ''),
          links: Array.isArray(data.links) ? (data.links as TelegramPostItem['links']) : [],
          images: Array.isArray(data.images) ? (data.images as string[]) : [],
          video: typeof data.video === 'string' ? data.video : null,
          views: typeof data.views === 'string' ? data.views : '',
          isAchievement: Boolean(data.isAchievement),
          manualAchievement: Boolean(data.manualAchievement),
          isPublished: data.isPublished !== false,
          fetchedAt: String(data.fetchedAt || ''),
        };
      })
      .sort((a, b) => Number(b.id) - Number(a.id));
  } catch {
    return [];
  }
}

export async function fetchTelegramFeed(params?: {
  limit?: number;
  before?: string;
}): Promise<TelegramFeedResponse> {
  const limitCount = Math.min(24, Math.max(1, params?.limit ?? 12));
  const qs = new URLSearchParams({ limit: String(limitCount) });
  if (params?.before) {
    qs.set('before', params.before);
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 11000);

  try {
    const [apiRes, firestoreOverrides] = await Promise.all([
      fetch(`/api/telegram/posts?${qs.toString()}`, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      }).then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as {
          ok: boolean;
          posts?: TelegramPostItem[];
          hasMore?: boolean;
          nextBefore?: string | null;
          stale?: boolean;
          channelUrl?: string;
          source?: string;
        };
      }),
      fetchFirestoreCachedTelegramPosts(50),
    ]);

    const overrideMap = new Map(firestoreOverrides.map((p) => [p.id, p]));
    const livePosts = Array.isArray(apiRes.posts) ? apiRes.posts : [];

    // Merge admin manualAchievement flags and Storage image URLs when present
    const mergedPosts = livePosts.map((post) => {
      const ov = overrideMap.get(post.id);
      if (!ov) return post;
      return {
        ...post,
        manualAchievement: Boolean(ov.manualAchievement),
        isAchievement: post.isAchievement || Boolean(ov.manualAchievement),
        images: post.images.length > 0 ? post.images : ov.images,
      };
    });

    if (mergedPosts.length > 0) {
      if (!params?.before) {
        writeLocalTelegramCache(mergedPosts);
      }
      return {
        posts: mergedPosts,
        hasMore: Boolean(apiRes.hasMore),
        nextBefore: apiRes.nextBefore || null,
        stale: Boolean(apiRes.stale),
        channelUrl: apiRes.channelUrl || TELEGRAM_CHANNEL_URL,
        source: apiRes.source || 'telegram-live',
      };
    }

    if (!params?.before && firestoreOverrides.length > 0) {
      return {
        posts: firestoreOverrides.slice(0, limitCount),
        hasMore: firestoreOverrides.length > limitCount,
        nextBefore:
          firestoreOverrides.length > 0
            ? firestoreOverrides[Math.min(limitCount, firestoreOverrides.length) - 1].id
            : null,
        stale: true,
        channelUrl: TELEGRAM_CHANNEL_URL,
        source: 'firestore-cache',
      };
    }

    return {
      posts: [],
      hasMore: false,
      nextBefore: null,
      stale: true,
      channelUrl: TELEGRAM_CHANNEL_URL,
      source: 'empty',
      error: !params?.before,
    };
  } catch {
    // Fallback gracefully to Firestore cache, then 24h client cache
    const fsPosts = await fetchFirestoreCachedTelegramPosts(40);
    const localPosts = readLocalTelegramCache();
    const pool = fsPosts.length > 0 ? fsPosts : localPosts;
    const filtered = params?.before
      ? pool.filter((p) => Number(p.id) < Number(params.before))
      : pool;
    const sliced = filtered.slice(0, limitCount);

    return {
      posts: sliced,
      hasMore: filtered.length > limitCount,
      nextBefore: sliced.length > 0 ? sliced[sliced.length - 1].id : null,
      stale: true,
      channelUrl: TELEGRAM_CHANNEL_URL,
      source: sliced.length > 0 ? 'client-fallback' : 'error',
      error: sliced.length === 0,
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export function selectAchievementPosts(
  allPosts: TelegramPostItem[],
  count = 3
): TelegramPostItem[] {
  if (!Array.isArray(allPosts) || allPosts.length === 0) return [];
  const nowMs = Date.now();
  const fourteenDaysMs = 14 * 24 * 60 * 60 * 1000;

  const isTagged = (p: TelegramPostItem) => Boolean(p.isAchievement || p.manualAchievement);

  // 1. Achievements published within the last 14 days
  const recentAchievements = allPosts.filter((p) => {
    if (!isTagged(p)) return false;
    const ts = new Date(p.datetime).getTime();
    return Number.isFinite(ts) && nowMs - ts <= fourteenDaysMs;
  });

  if (recentAchievements.length > 0) {
    return recentAchievements.slice(0, count);
  }

  // 2. Fallback to Admin-selected manualAchievement posts
  const adminPinned = allPosts.filter((p) => Boolean(p.manualAchievement));
  if (adminPinned.length >= count) {
    return adminPinned.slice(0, count);
  }

  // 3. Fallback to latest historical achievements matching keywords/hashtags
  const historical = allPosts.filter(
    (p) => isTagged(p) && !adminPinned.some((pinned) => pinned.id === p.id)
  );
  const combined = [...adminPinned, ...historical];
  if (combined.length > 0) {
    return combined.slice(0, count);
  }

  // 4. Final fallback: highlight top media/latest channel posts so showcase never renders empty
  const withMedia = allPosts.filter((p) => p.images.length > 0);
  return (withMedia.length >= count ? withMedia : allPosts).slice(0, count);
}

async function cachePostImageToFirebaseStorage(
  postId: string,
  localMediaUrl: string,
  index: number
): Promise<string> {
  if (!localMediaUrl.startsWith('/api/telegram/media/')) {
    return localMediaUrl;
  }
  try {
    const res = await fetch(localMediaUrl);
    if (!res.ok) return localMediaUrl;
    const blob = await res.blob();
    if (!blob.size || blob.size > 4 * 1024 * 1024) return localMediaUrl;
    const ref = storageRef(storage, `telegram/${postId}/${index}.jpg`);
    await uploadBytes(ref, blob, { contentType: 'image/jpeg' });
    return await getDownloadURL(ref);
  } catch {
    return localMediaUrl;
  }
}

export async function syncTelegramPostsToFirestoreByAdmin(
  admin: UserAccount,
  posts: TelegramPostItem[]
): Promise<number> {
  if (admin.role !== 'admin') {
    throw new Error('Faqat administrator Telegram postlarini sinxronlay oladi.');
  }

  const existingDocs = await fetchFirestoreCachedTelegramPosts(60);
  const existingMap = new Map(existingDocs.map((p) => [p.id, p]));
  const targets = posts.slice(0, 12);

  let synced = 0;
  for (const post of targets) {
    try {
      const existing = existingMap.get(post.id);
      const storedImages: string[] = [];
      for (let i = 0; i < Math.min(post.images.length, 3); i++) {
        const img = post.images[i];
        const existingImg = existing?.images?.[i];
        if (existingImg && existingImg.startsWith('https://')) {
          storedImages.push(existingImg);
        } else {
          storedImages.push(await cachePostImageToFirebaseStorage(post.id, img, i));
        }
      }

      const payload: Record<string, unknown> = {
        id: post.id,
        url: clampStr(post.url, 300),
        datetime: clampStr(post.datetime, 40),
        text: clampStr(post.text, 4900),
        links: (post.links || []).slice(0, 8),
        images: storedImages,
        isAchievement: Boolean(post.isAchievement),
        manualAchievement: Boolean(existing?.manualAchievement ?? post.manualAchievement ?? false),
        isPublished: true,
        fetchedAt: clampStr(post.fetchedAt || new Date().toISOString(), 40),
        updatedAt: serverTimestamp(),
      };
      if (post.video) payload.video = clampStr(post.video, 390);
      if (post.views) payload.views = clampStr(post.views, 38);

      await setDoc(doc(db, 'telegram_posts', post.id), payload, { merge: true });
      synced += 1;
    } catch (err) {
      console.warn(`Failed to sync Telegram post ${post.id}:`, err);
    }
  }

  await writeAuditLog({
    actorId: admin.uid,
    actorName: `${admin.firstName} ${admin.lastName}`,
    actorRole: 'admin',
    action: 'Telegram kanali postlari sinxronlandi',
    entityType: 'news',
    entityId: 'telegram_sync',
    details: `${synced} ta Telegram posti Firestore keshiga saqlandi.`,
  });

  return synced;
}

export async function toggleTelegramPostAchievementByAdmin(
  admin: UserAccount,
  post: TelegramPostItem,
  manualAchievement: boolean
): Promise<void> {
  if (admin.role !== 'admin') {
    throw new Error('Faqat administrator yutuq belgisini o‘zgartira oladi.');
  }

  const storedImages: string[] = [];
  for (let i = 0; i < Math.min(post.images.length, 3); i++) {
    storedImages.push(await cachePostImageToFirebaseStorage(post.id, post.images[i], i));
  }

  const payload: Record<string, unknown> = {
    id: post.id,
    url: clampStr(post.url, 300),
    datetime: clampStr(post.datetime, 40),
    text: clampStr(post.text, 4900),
    links: (post.links || []).slice(0, 8),
    images: storedImages,
    isAchievement: Boolean(post.isAchievement),
    manualAchievement,
    isPublished: true,
    fetchedAt: clampStr(post.fetchedAt || new Date().toISOString(), 40),
    updatedAt: serverTimestamp(),
  };
  if (post.video) payload.video = clampStr(post.video, 390);
  if (post.views) payload.views = clampStr(post.views, 38);

  try {
    await setDoc(doc(db, 'telegram_posts', post.id), payload, { merge: true });
    await writeAuditLog({
      actorId: admin.uid,
      actorName: `${admin.firstName} ${admin.lastName}`,
      actorRole: 'admin',
      action: manualAchievement
        ? 'Telegram posti yutuq sifatida belgilandi'
        : 'Telegram postidan yutuq belgisi olindi',
      entityType: 'news',
      entityId: post.id,
      details: `Post #${post.id} (${post.text.slice(0, 80)}).`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `telegram_posts/${post.id}`);
  }
}

// ==========================================
// NEW YEAR 10-MINUTE GAME REWARDS (+10 IDUM COIN)
// ==========================================

export async function claimNewYearGameReward(params: {
  student: UserAccount;
  sessionId: string;
  score: number;
  caughtCount: number;
  giftsCount: number;
  durationSeconds: number;
  startedAtMs: number;
  completedAtMs: number;
}): Promise<{ reward: NewYearGameReward; alreadyClaimed: boolean }> {
  if (params.student.role !== 'student' || params.student.status !== 'approved') {
    throw new Error('IDUM Coin mukofoti faqat tasdiqlangan o‘quvchilar uchun beriladi.');
  }

  const safeSessionId = params.sessionId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  if (safeSessionId.length < 8) {
    throw new Error('O‘yin sessiyasi identifikatori noto‘g‘ri.');
  }

  if (params.durationSeconds !== 600) {
    throw new Error('Mukofot olish uchun o‘yinni to‘liq 10 daqiqa davom ettirish kerak.');
  }

  if (params.completedAtMs < params.startedAtMs + 590_000) {
    throw new Error('10 daqiqalik o‘yin vaqti hali to‘liq tugamagan.');
  }

  const safeScore = Math.min(100000, Math.max(1, Math.floor(params.score)));
  const safeCaught = Math.min(10000, Math.max(1, Math.floor(params.caughtCount)));
  const safeGifts = Math.min(5000, Math.max(0, Math.floor(params.giftsCount)));
  const classId = clampStr(params.student.classId || 'unassigned', 128) || 'unassigned';
  const className = clampStr(params.student.className || 'Sinf', FIELD_LIMITS.classNameMax) || 'Sinf';
  const studentName =
    clampStr(`${params.student.firstName} ${params.student.lastName}`, 160) || 'O‘quvchi';

  const rewardRef = doc(db, 'new_year_game_rewards', safeSessionId);

  try {
    const result = await runTransaction(db, async (tx) => {
      const existingSnap = await tx.get(rewardRef);
      if (existingSnap.exists()) {
        return {
          reward: existingSnap.data() as NewYearGameReward,
          alreadyClaimed: true,
        };
      }

      const payload: NewYearGameReward = {
        id: safeSessionId,
        sessionId: safeSessionId,
        studentId: params.student.uid,
        studentName,
        classId,
        className,
        score: safeScore,
        caughtCount: safeCaught,
        giftsCount: safeGifts,
        durationSeconds: 600,
        coinsEarned: 10,
        startedAtMs: Math.floor(params.startedAtMs),
        completedAtMs: Math.floor(params.completedAtMs),
      };

      tx.set(rewardRef, {
        ...payload,
        createdAt: serverTimestamp(),
      });

      return {
        reward: payload,
        alreadyClaimed: false,
      };
    });

    if (!result.alreadyClaimed) {
      await writeAuditLog({
        actorId: params.student.uid,
        actorName: studentName,
        actorRole: 'student',
        action: 'Yangi yil o‘yini yakunlandi (+10 Coin)',
        entityType: 'reward',
        entityId: safeSessionId,
        studentId: params.student.uid,
        classId: params.student.classId || undefined,
        details: `10 daqiqalik Yangi yil o‘yini · ${safeScore} ball · ${safeCaught} element · +10 IDUM Coin`,
      }).catch((err) => {
        console.warn('New Year game reward audit log error:', err);
      });
    }

    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `new_year_game_rewards/${safeSessionId}`);
  }
}

export async function fetchStudentNewYearGameRewards(
  studentId: string
): Promise<NewYearGameReward[]> {
  if (!studentId) return [];
  try {
    const q = query(
      collection(db, 'new_year_game_rewards'),
      where('studentId', '==', studentId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as NewYearGameReward)
      .sort((a, b) => (b.completedAtMs || 0) - (a.completedAtMs || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'new_year_game_rewards');
  }
}


