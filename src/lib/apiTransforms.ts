import type {
  Announcement,
  AttendanceRecord,
  Candidate,
  Group,
  InternshipTask,
  ManagedUser,
  Mentor,
  ResultRecord,
  Semester,
  Student,
  Subject,
  Teacher,
} from "./types";

type MongoRef = string | { _id?: string; id?: string } | null | undefined;

export type ApiList<T> = {
  data: T[];
};

export type ApiItem<T> = {
  data: T;
};

export function normalizeMentor(value: any): Mentor {
  return {
    id: getId(value),
    name: value.name,
    email: value.email,
    expertise: value.expertise,
    capacity: value.capacity,
    active: Boolean(value.active),
  };
}

export function normalizeCandidate(value: any): Candidate {
  return {
    id: getId(value),
    name: value.name,
    email: value.email,
    phone: value.phone,
    university: value.university,
    program: value.program,
    status: value.status,
    mentorId: normalizeRef(value.mentorId),
    groupId: normalizeRef(value.groupId),
    score: value.score,
    attendanceRate: value.attendanceRate,
    joinedAt: toDateInput(value.joinedAt),
    notes: value.notes ?? "",
  };
}

export function normalizeGroup(value: any): Group {
  const attendanceArray: Array<{ candidateId?: MongoRef; present?: boolean }> = Array.isArray(value.attendance) ? value.attendance : [];
  const attendance = attendanceArray.reduce<Record<string, boolean>>((acc, item) => {
    const candidateId = normalizeRef(item.candidateId);
    if (candidateId) {
      acc[candidateId] = Boolean(item.present);
    }
    return acc;
  }, {});

  return {
    id: getId(value),
    name: value.name,
    track: value.track,
    mentorId: normalizeRef(value.mentorId) ?? "",
    startDate: toDateInput(value.startDate),
    endDate: toDateInput(value.endDate),
    memberIds: Array.isArray(value.memberIds) ? value.memberIds.map(normalizeRef).filter(Boolean) : [],
    attendance,
  };
}

export function normalizeTask(value: any): InternshipTask {
  return {
    id: getId(value),
    title: value.title,
    description: value.description,
    assigneeId: normalizeRef(value.assigneeId) ?? "",
    groupId: normalizeRef(value.groupId) ?? "",
    status: value.status,
    priority: value.priority,
    dueDate: toDateInput(value.dueDate),
    createdAt: toDateInput(value.createdAt),
  };
}

export function normalizeAnnouncement(value: any): Announcement {
  return {
    id: getId(value),
    groupId: normalizeRef(value.groupId) ?? "",
    title: value.title,
    body: value.body,
    createdAt: toDateInput(value.createdAt),
  };
}

export function normalizeTeacher(value: any): Teacher {
  return {
    id: getId(value),
    name: value.name,
    email: value.email,
    expertise: value.expertise,
    userId: normalizeRef(value.userId),
    active: Boolean(value.active),
  };
}

export function normalizeStudent(value: any): Student {
  return {
    id: getId(value),
    name: value.name,
    email: value.email,
    userId: normalizeRef(value.userId),
    active: Boolean(value.active),
  };
}

export function normalizeSemester(value: any): Semester {
  return {
    id: getId(value),
    name: value.name,
    startDate: value.startDate ? toDateInput(value.startDate) : "",
    endDate: value.endDate ? toDateInput(value.endDate) : "",
    status: value.status ?? "Active",
  };
}

export function normalizeSubject(value: any): Subject {
  return {
    id: getId(value),
    name: value.name,
    code: value.code,
    semesterId: normalizeRef(value.semesterId) ?? "",
    assignedTeacherId: normalizeRef(value.assignedTeacherId),
  };
}

export function normalizeAttendance(value: any): AttendanceRecord {
  return {
    id: getId(value),
    subjectId: normalizeRef(value.subjectId) ?? "",
    studentId: normalizeRef(value.studentId) ?? "",
    date: toDateInput(value.date),
    present: Boolean(value.present),
  };
}

export function normalizeResult(value: any): ResultRecord {
  const semester = typeof value.semesterId === "object" && value.semesterId ? value.semesterId : null;
  const subject = typeof value.subjectId === "object" && value.subjectId ? value.subjectId : null;

  return {
    id: getId(value),
    studentId: normalizeRef(value.studentId) ?? "",
    semesterId: normalizeRef(value.semesterId) ?? "",
    semesterName: semester?.name,
    semesterStatus: semester?.status,
    subjectId: normalizeRef(value.subjectId) ?? "",
    subjectName: subject?.name,
    subjectCode: subject?.code,
    grade: value.grade,
    gpa: value.gpa ?? gradeToGpa(value.grade),
  };
}

export function normalizeManagedUser(value: any): ManagedUser {
  return {
    id: getId(value),
    name: value.name,
    email: value.email,
    role: value.role,
    active: Boolean(value.active),
    createdAt: value.createdAt ? toDateInput(value.createdAt) : undefined,
  };
}

export function candidatePayload(candidate: Candidate) {
  const { id: _id, ...payload } = candidate;
  return emptyToUndefined(payload);
}

export function groupPayload(group: Group) {
  const { id: _id, attendance, ...payload } = group;
  return {
    ...emptyToUndefined(payload),
    attendance: Object.entries(attendance).map(([candidateId, present]) => ({
      candidateId,
      date: new Date().toISOString(),
      present,
    })),
  };
}

export function taskPayload(task: InternshipTask) {
  const { id: _id, createdAt: _createdAt, ...payload } = task;
  return emptyToUndefined(payload);
}

export function announcementPayload(announcement: Announcement) {
  const { id: _id, createdAt: _createdAt, ...payload } = announcement;
  return emptyToUndefined(payload);
}

export function mentorPayload(mentor: Mentor) {
  const { id: _id, ...payload } = mentor;
  return emptyToUndefined(payload);
}

export function profilePayload<T extends { id: string }>(item: T) {
  const { id: _id, ...payload } = item;
  return emptyToUndefined(payload as Record<string, unknown>);
}

function getId(value: any) {
  return String(value.id ?? value._id ?? "");
}

function normalizeRef(ref: MongoRef) {
  if (!ref) {
    return undefined;
  }
  if (typeof ref === "string") {
    return ref;
  }
  return ref.id ?? ref._id;
}

function toDateInput(value: string | Date | undefined) {
  if (!value) {
    return new Date().toISOString().slice(0, 10);
  }
  return new Date(value).toISOString().slice(0, 10);
}

function emptyToUndefined<T extends Record<string, unknown>>(value: T) {
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, item === "" ? undefined : item]));
}

function gradeToGpa(grade: number) {
  if (grade >= 90) return 4;
  if (grade >= 80) return 3;
  if (grade >= 70) return 2;
  if (grade >= 60) return 1;
  return 0;
}

