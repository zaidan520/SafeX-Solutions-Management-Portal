import { Router } from "express";
import { asyncHandler } from "../lib/asyncHandler.js";
import { HttpError } from "../lib/httpError.js";
import { assertObjectId } from "../lib/mongo.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { Candidate } from "../models/Candidate.js";
import { Group } from "../models/Group.js";
import { Mentor } from "../models/Mentor.js";
import { mentorSchema } from "../schemas/resourceSchemas.js";

export const mentorRouter = Router();

mentorRouter.use(requireAuth);

mentorRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const mentors = await Mentor.find().sort({ createdAt: -1 }).lean();
    res.json({ data: mentors });
  }),
);

mentorRouter.post(
  "/",
  requireRole("Admin"),
  validateBody(mentorSchema),
  asyncHandler(async (req, res) => {
    const mentor = await Mentor.create(req.body);
    res.status(201).json({ data: mentor });
  }),
);

mentorRouter.put(
  "/:id",
  requireRole("Admin"),
  validateBody(mentorSchema.partial()),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const mentor = await Mentor.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).lean();

    if (!mentor) {
      throw new HttpError(404, "Mentor not found");
    }

    res.json({ data: mentor });
  }),
);

mentorRouter.delete(
  "/:id",
  requireRole("Admin"),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const mentor = await Mentor.findByIdAndDelete(req.params.id).lean();

    if (!mentor) {
      throw new HttpError(404, "Mentor not found");
    }

    await Candidate.updateMany({ mentorId: req.params.id }, { $unset: { mentorId: "" } });
    await Group.updateMany({ mentorId: req.params.id }, { $unset: { mentorId: "" } });
    res.status(204).send();
  }),
);
