import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../lib/asyncHandler.js";
import { HttpError } from "../lib/httpError.js";
import { assertObjectId, toObjectId } from "../lib/mongo.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { Announcement } from "../models/Announcement.js";
import { Candidate } from "../models/Candidate.js";
import { Group } from "../models/Group.js";
import { Task } from "../models/Task.js";
import { groupSchema } from "../schemas/resourceSchemas.js";
import { objectId } from "../schemas/common.js";

const memberSchema = z.object({ candidateId: objectId });
const attendanceSchema = z.object({
  candidateId: objectId,
  date: z.coerce.date(),
  present: z.boolean(),
});

export const groupRouter = Router();

groupRouter.use(requireAuth);

groupRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const groups = await Group.find()
      .populate("mentorId", "name email expertise")
      .populate("memberIds", "name email program status score attendanceRate")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ data: groups });
  }),
);

groupRouter.post(
  "/",
  validateBody(groupSchema),
  asyncHandler(async (req, res) => {
    const group = await Group.create(req.body);
    await Candidate.updateMany({ _id: { $in: group.memberIds } }, { groupId: group._id });
    res.status(201).json({ data: group });
  }),
);

groupRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const group = await Group.findById(req.params.id)
      .populate("mentorId", "name email expertise")
      .populate("memberIds", "name email program status score attendanceRate")
      .lean();

    if (!group) {
      throw new HttpError(404, "Group not found");
    }

    res.json({ data: group });
  }),
);

groupRouter.put(
  "/:id",
  validateBody(groupSchema.partial()),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const group = await Group.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).lean();

    if (!group) {
      throw new HttpError(404, "Group not found");
    }

    if (req.body.memberIds) {
      await Candidate.updateMany({ groupId: group._id }, { $unset: { groupId: "" } });
      await Candidate.updateMany({ _id: { $in: req.body.memberIds } }, { groupId: group._id });
    }

    res.json({ data: group });
  }),
);

groupRouter.post(
  "/:id/members",
  validateBody(memberSchema),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const group = await Group.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { memberIds: toObjectId(req.body.candidateId) } },
      { new: true },
    ).lean();

    if (!group) {
      throw new HttpError(404, "Group not found");
    }

    await Candidate.findByIdAndUpdate(req.body.candidateId, { groupId: group._id });
    res.json({ data: group });
  }),
);

groupRouter.delete(
  "/:id/members/:candidateId",
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    assertObjectId(req.params.candidateId);
    const candidateObjectId = toObjectId(req.params.candidateId);
    const group = await Group.findByIdAndUpdate(
      req.params.id,
      { $pull: { memberIds: candidateObjectId, attendance: { candidateId: candidateObjectId } } },
      { new: true },
    ).lean();

    if (!group) {
      throw new HttpError(404, "Group not found");
    }

    await Candidate.findByIdAndUpdate(req.params.candidateId, { $unset: { groupId: "" } });
    res.json({ data: group });
  }),
);

groupRouter.patch(
  "/:id/attendance",
  validateBody(attendanceSchema),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const group = await Group.findById(req.params.id);

    if (!group) {
      throw new HttpError(404, "Group not found");
    }

    const candidateId = toObjectId(req.body.candidateId);
    group.attendance.pull({ candidateId, date: req.body.date });
    group.attendance.push({
      candidateId,
      date: req.body.date,
      present: req.body.present,
    });
    await group.save();

    res.json({ data: group });
  }),
);

groupRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const group = await Group.findByIdAndDelete(req.params.id).lean();

    if (!group) {
      throw new HttpError(404, "Group not found");
    }

    await Candidate.updateMany({ groupId: group._id }, { $unset: { groupId: "" } });
    await Task.deleteMany({ groupId: group._id });
    await Announcement.deleteMany({ groupId: group._id });
    res.status(204).send();
  }),
);
