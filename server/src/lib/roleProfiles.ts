import { HttpError } from "./httpError.js";
import { Student } from "../models/Student.js";
import { Subject } from "../models/Subject.js";
import { Teacher } from "../models/Teacher.js";

export async function getTeacherProfileForUser(userId: string) {
  const teacher = await Teacher.findOne({ userId }).lean();

  if (!teacher) {
    throw new HttpError(403, "Teacher profile is not linked to this account");
  }

  return teacher;
}

export async function getStudentProfileForUser(userId: string) {
  const student = await Student.findOne({ userId }).lean();

  if (!student) {
    throw new HttpError(403, "Student profile is not linked to this account");
  }

  return student;
}

export async function assertTeacherOwnsSubject(userId: string, subjectId: string) {
  const teacher = await getTeacherProfileForUser(userId);
  const subject = await Subject.findOne({ _id: subjectId, assignedTeacherId: teacher._id }).lean();

  if (!subject) {
    throw new HttpError(403, "This subject is not assigned to the current teacher");
  }

  return { teacher, subject };
}
