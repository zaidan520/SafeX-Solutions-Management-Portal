import { Router } from "express";
import { asyncHandler } from "../lib/asyncHandler.js";
import { HttpError } from "../lib/httpError.js";
import { assertObjectId } from "../lib/mongo.js";
import { assertTeacherOwnsSubject } from "../lib/roleProfiles.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { Attendance } from "../models/Attendance.js";
import { Student } from "../models/Student.js";
import { Subject } from "../models/Subject.js";
import { attendanceUpsertSchema } from "../schemas/resourceSchemas.js";

export const attendanceRouter = Router();

attendanceRouter.use(requireAuth, requireRole("Admin", "Teacher"));

attendanceRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const subjectId = String(req.query.subjectId ?? "");
    const date = String(req.query.date ?? "");

    assertObjectId(subjectId);

    if (req.user?.role === "Teacher") {
      await assertTeacherOwnsSubject(req.user.id, subjectId);
    }

    const subject = await Subject.findById(subjectId).lean();

    if (!subject) {
      throw new HttpError(404, "Subject not found");
    }

    const students = await Student.find({ active: true }).sort({ name: 1 }).lean();
    const records = await Attendance.find({ subjectId, date: new Date(date) }).lean();
    res.json({ data: { subject, students, records } });
  }),
);

attendanceRouter.post(
  "/",
  validateBody(attendanceUpsertSchema),
  asyncHandler(async (req, res) => {
    if (req.user?.role === "Teacher") {
      await assertTeacherOwnsSubject(req.user.id, req.body.subjectId);
    }

    const operations = req.body.records.map((record: { studentId: string; present: boolean }) => ({
      updateOne: {
        filter: { subjectId: req.body.subjectId, studentId: record.studentId, date: req.body.date },
        update: { $set: { present: record.present } },
        upsert: true,
      },
    }));

    if (operations.length) {
      await Attendance.bulkWrite(operations);
    }

    const records = await Attendance.find({ subjectId: req.body.subjectId, date: req.body.date }).lean();
    res.json({ data: records });
  }),
);
