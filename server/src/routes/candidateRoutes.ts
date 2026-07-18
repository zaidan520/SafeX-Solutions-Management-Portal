import { Router } from "express";
import { asyncHandler } from "../lib/asyncHandler.js";
import { HttpError } from "../lib/httpError.js";
import { assertObjectId } from "../lib/mongo.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { Candidate } from "../models/Candidate.js";
import { Group } from "../models/Group.js";
import { Task } from "../models/Task.js";
import { candidateSchema } from "../schemas/resourceSchemas.js";

export const candidateRouter = Router();

candidateRouter.use(requireAuth);

candidateRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const candidates = await Candidate.find()
      .populate("mentorId", "name email expertise")
      .populate("groupId", "name track")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ data: candidates });
  }),
);

candidateRouter.post(
  "/",
  validateBody(candidateSchema),
  asyncHandler(async (req, res) => {
    const candidate = await Candidate.create(req.body);

    if (candidate.groupId) {
      await Group.findByIdAndUpdate(candidate.groupId, {
        $addToSet: { memberIds: candidate._id },
      });
    }

    res.status(201).json({ data: candidate });
  }),
);

candidateRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const candidate = await Candidate.findById(req.params.id)
      .populate("mentorId", "name email expertise")
      .populate("groupId", "name track")
      .lean();

    if (!candidate) {
      throw new HttpError(404, "Candidate not found");
    }

    res.json({ data: candidate });
  }),
);

candidateRouter.put(
  "/:id",
  validateBody(candidateSchema.partial()),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const previous = await Candidate.findById(req.params.id).lean();

    if (!previous) {
      throw new HttpError(404, "Candidate not found");
    }

    const candidate = await Candidate.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).lean();

    if (previous.groupId?.toString() !== req.body.groupId) {
      if (previous.groupId) {
        await Group.findByIdAndUpdate(previous.groupId, {
          $pull: { memberIds: previous._id, attendance: { candidateId: previous._id } },
        });
      }

      if (req.body.groupId) {
        await Group.findByIdAndUpdate(req.body.groupId, {
          $addToSet: { memberIds: previous._id },
        });
      }
    }

    res.json({ data: candidate });
  }),
);

candidateRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const candidate = await Candidate.findByIdAndDelete(req.params.id).lean();

    if (!candidate) {
      throw new HttpError(404, "Candidate not found");
    }

    await Group.updateMany(
      {},
      { $pull: { memberIds: candidate._id, attendance: { candidateId: candidate._id } } },
    );
    await Task.deleteMany({ assigneeId: candidate._id });
    res.status(204).send();
  }),
);
