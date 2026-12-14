# 131-IDUM Security Specification (Phase 0)

## Data Invariants

1. **No Self-Assigned Privileged Roles**: A user registering via self-signup can ONLY create `/users/{uid}` with `role == 'student'` and `status == 'pending'`. Creating a user with `role == 'teacher'` or `role == 'admin'` via self-signup MUST be rejected unless the caller is already an Admin.
2. **PII Isolation**: `/users/{uid}` contains email and login identifiers and is readable ONLY by the owner (`uid == request.auth.uid`) or an Admin (`isAdmin()`). Teachers and other students read non-PII `/students_roster/{uid}` and `/teachers_public/{uid}`.
3. **Class-Scoped Teacher Access**: A teacher can ONLY read/list `/students_roster` entries where `request.auth.uid in resource.data.teacherIds` or `resource.data.homeroomTeacherId == request.auth.uid`, and can ONLY create `/grades` or `/behavior_logs` for classes where the class document lists `request.auth.uid in teacherIds` or `homeroomTeacherId == request.auth.uid`.
4. **Student Data Ownership**: A student can ONLY read/list their own `/grades`, `/behavior_logs`, `/appeals`, `/notifications`, and `/students_roster` documents.
5. **Score & Severity Integrity**: Grades MUST be integers between `0` and `5`. Behavior severity MUST be one of `['warning', 'red_flag', 'positive']`.
6. **Immutable Audit Trail**: Documents in `/audit_logs/{logId}` can NEVER be updated or deleted by any client (including admins).
7. **Server-Enforced Timestamps**: `createdAt` and `updatedAt` MUST equal `request.time` on writes, and `createdAt` is immutable on updates.
8. **Path ID Hardening**: All document IDs are validated against `^[a-zA-Z0-9_\-]+$` (max 128 chars) on single-document operations.
9. **Ranking Integrity**: `/student_rankings/{studentUid}` contains non-PII average metrics and can ONLY be written by Admins or Teachers assigned to the student's class. Students can read active rankings but can NEVER tamper with their own or others' average scores.
10. **Atomic Event Capacity & Uniqueness**: `/event_registrations/{eventId}_{studentId}` requires deterministic ID `{eventId}_{request.auth.uid}`, must be paired atomically with a `registeredCount + 1` update on `/events/{eventId}`, and cannot exceed `totalCapacity` or `perClassLimit`. Only Admins can read the full participants list; students can only read their own registrations.
11. **Daily Homeroom Attendance Ownership & Uniqueness**: Students can ONLY read their own `/attendance/{id}` records (`studentId == request.auth.uid`). Only Admins or the class's assigned **homeroom teacher** (`classes/{classId}.homeroomTeacherId == request.auth.uid`) can create/update/read daily attendance for students in that class. Non-homeroom subject teachers are strictly denied. Deterministic IDs (`{date}_{studentId}`) enforce at most one daily attendance record per student/class per day.
12. **News & Schedule Integrity**: `/school_news/{id}` can ONLY be created/updated/deleted by Admins; approved users can only read published posts (`isPublished == true`). `schedules.homework` is bounded to 500 characters and editable only by Admins.
13. **Class-Scoped Chat & Dynamic Homeroom Teacher Binding**: `/class_chat_messages/{msgId}` can ONLY be read or created by Admins, approved students in that exact `classId` (`isStudentInClass(classId)`), or that class's current homeroom teacher (`isHomeroomTeacherOfClass(classId)`). `/homeroom_chat_messages/{msgId}` can ONLY be read by the participating `studentId`, the participating `teacherId`, or an Admin, and on creation MUST match `classes/{classId}.homeroomTeacherId`. `/chat_read_states/{stateId}` is strictly owner-scoped (`userId == request.auth.uid`) with deterministic ID `{userId}_{channelKey}`.
14. **Confidential Trust Box Isolation**: `/trust_box_messages/{msgId}` can ONLY be read by the student author (`senderUid == request.auth.uid`), an Admin, or an approved Inspector/Psychologist (`recipientRole in ['inspector', 'psychologist']`). Other students, classmates, and teachers are strictly denied access.

## The "Dirty Dozen" Adversarial Payloads

1. **Privilege Escalation on Signup**: Student sends `POST /users/{uid}` with `{ role: 'admin', status: 'approved' }`. Expected: `PERMISSION_DENIED`.
2. **Teacher Self-Signup**: Unprivileged user sends `POST /users/{uid}` with `{ role: 'teacher', status: 'approved' }`. Expected: `PERMISSION_DENIED`.
3. **Admin Status Tampering**: Approved student updates `/users/{uid}` with `{ status: 'approved', role: 'admin' }`. Expected: `PERMISSION_DENIED`.
4. **Email Spoofing Admin Bypass**: User with unverified email token (`email_verified: false`, `email: 'xusniddinovxusan31@gmail.com'`) attempts to read `/users`. Expected: `PERMISSION_DENIED`.
5. **Cross-Student Grade Snooping**: Student A attempts `GET /grades/{studentBGradeId}` or lists `/grades` without `studentId == studentA.uid`. Expected: `PERMISSION_DENIED`.
6. **Cross-Class Teacher Grading**: Teacher assigned to `8-A` attempts `POST /grades` for a student in `10-B` where they are not in `teacherIds`. Expected: `PERMISSION_DENIED`.
7. **Shadow Field Injection**: Teacher updates `/grades/{id}` with `{ score: 5, isVerifiedByAdmin: true }`. Expected: `PERMISSION_DENIED`.
8. **Score Range Overflow**: Teacher creates `/grades/{id}` with `{ score: 10 }` or `{ score: -1 }`. Expected: `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: User creates `/grades/{id}` with a backdated `createdAt` (`!= request.time`). Expected: `PERMISSION_DENIED`.
10. **Audit Log Deletion / Tampering**: Teacher or Admin attempts `UPDATE` or `DELETE` on `/audit_logs/{logId}`. Expected: `PERMISSION_DENIED`.
11. **Appeal Auto-Approval by Student**: Student creates `/appeals/{id}` with `{ status: 'approved' }`. Expected: `PERMISSION_DENIED`.
12. **Path ID Poisoning**: User attempts `CREATE /grades/{1500_char_junk_id}`. Expected: `PERMISSION_DENIED`.
13. **Student Ranking Score Forgery**: Student attempts `UPDATE /student_rankings/{studentUid}` with `{ averageScore: 5.0 }`. Expected: `PERMISSION_DENIED`.
14. **Duplicate / Non-Atomic Event Registration**: Student attempts `CREATE /event_registrations/arbitraryId` or registers without incrementing `/events/{eventId}.registeredCount`. Expected: `PERMISSION_DENIED`.
15. **Event Over-Capacity Bypass**: Student attempts to register when `registeredCount == totalCapacity` or class count equals `perClassLimit`. Expected: `PERMISSION_DENIED`.
16. **Cross-Student Attendance Snooping**: Student A attempts `GET /attendance/{studentBRecordId}`. Expected: `PERMISSION_DENIED`.
17. **Student News Publishing**: Student or Teacher attempts `CREATE /school_news/{id}`. Expected: `PERMISSION_DENIED`.
18. **Unpublished News Read**: Student attempts `GET /school_news/{draftId}` where `isPublished == false`. Expected: `PERMISSION_DENIED`.
19. **Non-Homeroom Subject Teacher Attendance Access**: Subject teacher assigned to `10-B` (`uid in teacherIds`, `uid != homeroomTeacherId`) attempts `GET` or `CREATE /attendance/{date}_{studentId}` for `10-B`. Expected: `PERMISSION_DENIED`.
20. **Duplicate / Non-Deterministic Daily Attendance ID**: Homeroom teacher attempts `CREATE /attendance/arbitraryId` instead of `{date}_{studentId}`. Expected: `PERMISSION_DENIED`.
21. **Cross-Class Chat Snooping**: Student in `9-A` attempts `LIST /class_chat_messages` with `where('classId', '==', 'class_10b')` or `CREATE` in `class_10b`. Expected: `PERMISSION_DENIED`.
22. **Wrong Homeroom Teacher 1-on-1 Message**: Student in `10-B` attempts `CREATE /homeroom_chat_messages` targeting a teacher who is NOT `classes/class_10b.homeroomTeacherId`. Expected: `PERMISSION_DENIED`.
23. **Classmate Trust Box Snooping**: Student B attempts `GET /trust_box_messages/{studentAMsgId}` or `LIST /trust_box_messages` without `senderUid == studentB.uid`. Expected: `PERMISSION_DENIED`.
