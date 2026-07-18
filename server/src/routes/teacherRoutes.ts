import { Router } from "express";
import { asyncHandler } from "../lib/asyncHandler.js";
import { HttpError } from "../lib/httpError.js";
import { assertObjectId } from "../lib/mongo.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { Teacher } from "../models/Teacher.js";
import { teacherSchema } from "../schemas/resourceSchemas.js";

export const teacherRouter = Router();

teacherRouter.use(requireAuth, requireRole("Admin"));

teacherRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const teachers = await Teacher.find().populate("userId", "name email role active").sort({ createdAt: -1 }).lean();
    res.json({ data: teachers });
  }),
);

teacherRouter.post(
  "/",
  validateBody(teacherSchema),
  asyncHandler(async (req, res) => {
    const teacher = await Teacher.create(req.body);
    res.status(201).json({ data: teacher });
  }),
);

teacherRouter.put(
  "/:id",
  validateBody(teacherSchema.partial()),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const teacher = await Teacher.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).lean();

    if (!teacher) {
      throw new HttpError(404, "Teacher not found");
    }

    res.json({ data: teacher });
  }),
);

teacherRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const teacher = await Teacher.findByIdAndDelete(req.params.id).lean();

    if (!teacher) {
      throw new HttpError(404, "Teacher not found");
    }

    res.status(204).send();
  }),
);
