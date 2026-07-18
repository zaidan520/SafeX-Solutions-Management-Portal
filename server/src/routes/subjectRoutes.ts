import { Router } from "express";
import { asyncHandler } from "../lib/asyncHandler.js";
import { HttpError } from "../lib/httpError.js";
import { assertObjectId } from "../lib/mongo.js";
import { getTeacherProfileForUser } from "../lib/roleProfiles.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { Subject } from "../models/Subject.js";
import { subjectSchema } from "../schemas/resourceSchemas.js";

export const subjectRouter = Router();

subjectRouter.use(requireAuth);

subjectRouter.get(
  "/",
  requireRole("Admin", "Teacher"),
  asyncHandler(async (req, res) => {
    const query: Record<string, unknown> = {};

    if (req.user?.role === "Teacher") {
      const teacher = await getTeacherProfileForUser(req.user.id);
      query.assignedTeacherId = teacher._id;
    }

    const subjects = await Subject.find(query)
      .populate("semesterId", "name startDate endDate status")
      .populate("assignedTeacherId", "name email expertise")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ data: subjects });
  }),
);

subjectRouter.post(
  "/",
  requireRole("Admin"),
  validateBody(subjectSchema),
  asyncHandler(async (req, res) => {
    const subject = await Subject.create(req.body);
    res.status(201).json({ data: subject });
  }),
);

subjectRouter.put(
  "/:id",
  requireRole("Admin"),
  validateBody(subjectSchema.partial()),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const subject = await Subject.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).lean();

    if (!subject) {
      throw new HttpError(404, "Subject not found");
    }

    res.json({ data: subject });
  }),
);

subjectRouter.delete(
  "/:id",
  requireRole("Admin"),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const subject = await Subject.findByIdAndDelete(req.params.id).lean();

    if (!subject) {
      throw new HttpError(404, "Subject not found");
    }

    res.status(204).send();
  }),
);
