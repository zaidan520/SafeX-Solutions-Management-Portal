import { Router } from "express";
import { asyncHandler } from "../lib/asyncHandler.js";
import { HttpError } from "../lib/httpError.js";
import { assertObjectId } from "../lib/mongo.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { Announcement } from "../models/Announcement.js";
import { announcementSchema } from "../schemas/resourceSchemas.js";

export const announcementRouter = Router();

announcementRouter.use(requireAuth);

announcementRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const query = typeof req.query.groupId === "string" ? { groupId: req.query.groupId } : {};
    const announcements = await Announcement.find(query)
      .populate("groupId", "name track")
      .populate("authorId", "name email role")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ data: announcements });
  }),
);

announcementRouter.post(
  "/",
  validateBody(announcementSchema),
  asyncHandler(async (req, res) => {
    const announcement = await Announcement.create({
      ...req.body,
      authorId: req.user?.id,
    });
    res.status(201).json({ data: announcement });
  }),
);

announcementRouter.put(
  "/:id",
  validateBody(announcementSchema.partial()),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const announcement = await Announcement.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).lean();

    if (!announcement) {
      throw new HttpError(404, "Announcement not found");
    }

    res.json({ data: announcement });
  }),
);

announcementRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const announcement = await Announcement.findByIdAndDelete(req.params.id).lean();

    if (!announcement) {
      throw new HttpError(404, "Announcement not found");
    }

    res.status(204).send();
  }),
);
