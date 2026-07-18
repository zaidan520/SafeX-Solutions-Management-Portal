export type Role = "SuperAdmin" | "Admin" | "Mentor" | "Teacher" | "Student";

export type PageKey =
  | "dashboard"
  | "candidates"
  | "groups"
  | "tasks"
  | "reports"
  | "settings"
  | "attendance"
  | "results"
  | "semesters"
  | "subjects"
  | "user-management";

export type CandidateStatus =
  | "Applied"
  | "Interviewing"
  | "Shortlisted"
  | "Active"
  | "Completed"
  | "Rejected";

export type Candidate = {
  id: string;
  name: string;
  email: string;
  phone: string;
  university: string;
  program: string;
  status: CandidateStatus;
  mentorId?: string;
  groupId?: string;
  score: number;
  attendanceRate: number;
  joinedAt: string;
  notes: string;
};

export type Mentor = {
  id: string;
  name: string;
  email: string;
  expertise: string;
  capacity: number;
  active: boolean;
};

export type Group = {
  id: string;
  name: string;
  track: string;
  mentorId: string;
  startDate: string;
  endDate: string;
  memberIds: string[];
  attendance: Record<string, boolean>;
};

export type TaskStatus = "To Do" | "In Progress" | "Completed";
export type TaskPriority = "Low" | "Medium" | "High";

export type InternshipTask = {
  id: string;
  title: string;
  description: string;
  assigneeId: string;
  groupId: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  createdAt: string;
};

export type Announcement = {
  id: string;
  groupId: string;
  title: string;
  body: string;
  createdAt: string;
};

export type Teacher = {
  id: string;
  name: string;
  email: string;
  expertise: string;
  userId?: string;
  active: boolean;
};

export type Student = {
  id: string;
  name: string;
  email: string;
  userId?: string;
  active: boolean;
};

export type Semester = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: "Active" | "Inactive";
};

export type Subject = {
  id: string;
  name: string;
  code: string;
  semesterId: string;
  assignedTeacherId?: string;
};

export type AttendanceRecord = {
  id: string;
  subjectId: string;
  studentId: string;
  date: string;
  present: boolean;
};

export type ResultRecord = {
  id: string;
  studentId: string;
  semesterId: string;
  semesterName?: string;
  semesterStatus?: "Active" | "Inactive";
  subjectId: string;
  subjectName?: string;
  subjectCode?: string;
  grade: number;
  gpa: number;
};

export type ResultsResponse = {
  results: ResultRecord[];
  gpa: number;
  scale: Array<{ min: number; max: number; gpa: number }>;
};

export type ManagedUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  createdAt?: string;
};

