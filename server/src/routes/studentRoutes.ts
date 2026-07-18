import { Router } from "express";
import { asyncHandler } from "../lib/asyncHandler.js";
import { HttpError } from "../lib/httpError.js";
import { assertObjectId } from "../lib/mongo.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { Student } from "../models/Student.js";
import { studentSchema } from "../schemas/resourceSchemas.js";

export const studentRouter = Router();

studentRouter.use(requireAuth, requireRole("Admin", "Teacher"));

studentRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const students = await Student.find().populate("userId", "name email role active").sort({ createdAt: -1 }).lean();
    res.json({ data: students });
  }),
);

studentRouter.post(
  "/",
  requireRole("Admin"),
  validateBody(studentSchema),
  asyncHandler(async (req, res) => {
    const student = await Student.create(req.body);
    res.status(201).json({ data: student });
  }),
);

studentRouter.put(
  "/:id",
  requireRole("Admin"),
  validateBody(studentSchema.partial()),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const student = await Student.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).lean();

    if (!student) {
      throw new HttpError(404, "Student not found");
    }

    res.json({ data: student });
  }),
);

studentRouter.delete(
  "/:id",
  requireRole("Admin"),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const student = await Student.findByIdAndDelete(req.params.id).lean();

    if (!student) {
      throw new HttpError(404, "Student not found");
    }

    res.status(204).send();
  }),
);
