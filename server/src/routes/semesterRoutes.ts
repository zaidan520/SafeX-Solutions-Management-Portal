import { Router } from "express";
import { asyncHandler } from "../lib/asyncHandler.js";
import { HttpError } from "../lib/httpError.js";
import { assertObjectId } from "../lib/mongo.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { Semester } from "../models/Semester.js";
import { semesterSchema } from "../schemas/resourceSchemas.js";

export const semesterRouter = Router();

semesterRouter.use(requireAuth, requireRole("Admin"));

semesterRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const semesters = await Semester.find().sort({ startDate: -1 }).lean();
    res.json({ data: semesters });
  }),
);

semesterRouter.post(
  "/",
  validateBody(semesterSchema),
  asyncHandler(async (req, res) => {
    const semester = await Semester.create(req.body);
    res.status(201).json({ data: semester });
  }),
);

semesterRouter.put(
  "/:id",
  validateBody(semesterSchema.partial()),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const semester = await Semester.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).lean();

    if (!semester) {
      throw new HttpError(404, "Semester not found");
    }

    res.json({ data: semester });
  }),
);

semesterRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const semester = await Semester.findByIdAndDelete(req.params.id).lean();

    if (!semester) {
      throw new HttpError(404, "Semester not found");
    }

    res.status(204).send();
  }),
);
