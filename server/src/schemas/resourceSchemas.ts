import { z } from "zod";
import { emptyStringToUndefined, objectId, optionalObjectId } from "./common.js";

export const mentorSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  expertise: z.string().min(2),
  capacity: z.coerce.number().min(1).max(30),
  active: z.boolean().default(true),
  userId: z.preprocess(emptyStringToUndefined, optionalObjectId),
});

export const candidateSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(7),
  university: z.string().min(2),
  program: z.string().min(2),
  status: z.enum(["Applied", "Interviewing", "Shortlisted", "Active", "Completed", "Rejected"]),
  mentorId: z.preprocess(emptyStringToUndefined, optionalObjectId),
  groupId: z.preprocess(emptyStringToUndefined, optionalObjectId),
  score: z.coerce.number().min(0).max(100),
  attendanceRate: z.coerce.number().min(0).max(100),
  joinedAt: z.coerce.date(),
  notes: z.string().max(600).default(""),
});

export const groupSchema = z.object({
  name: z.string().min(2),
  track: z.string().min(2),
  mentorId: objectId,
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  memberIds: z.array(objectId).default([]),
  attendance: z
    .array(
      z.object({
        candidateId: objectId,
        date: z.coerce.date(),
        present: z.boolean(),
      }),
    )
    .default([]),
});

export const taskSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(8),
  assigneeId: objectId,
  groupId: objectId,
  status: z.enum(["To Do", "In Progress", "Completed"]),
  priority: z.enum(["Low", "Medium", "High"]),
  dueDate: z.coerce.date(),
});

export const announcementSchema = z.object({
  groupId: objectId,
  title: z.string().min(3),
  body: z.string().min(8),
});

export const teacherSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  expertise: z.string().min(2),
  userId: z.preprocess(emptyStringToUndefined, optionalObjectId),
  active: z.boolean().default(true),
});

export const studentSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  userId: z.preprocess(emptyStringToUndefined, optionalObjectId),
  active: z.boolean().default(true),
});

export const semesterSchema = z.object({
  name: z.string().min(2),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  status: z.enum(["Active", "Inactive"]).default("Active"),
});

export const subjectSchema = z.object({
  name: z.string().min(2),
  code: z.string().min(2),
  semesterId: objectId,
  assignedTeacherId: z.preprocess(emptyStringToUndefined, optionalObjectId),
});

export const attendanceQuerySchema = z.object({
  subjectId: objectId,
  date: z.coerce.date(),
});

export const attendanceUpsertSchema = z.object({
  subjectId: objectId,
  date: z.coerce.date(),
  records: z.array(
    z.object({
      studentId: objectId,
      present: z.boolean(),
    }),
  ),
});

export const resultSchema = z.object({
  studentId: objectId,
  semesterId: objectId,
  subjectId: objectId,
  grade: z.coerce.number().min(0).max(100),
});
