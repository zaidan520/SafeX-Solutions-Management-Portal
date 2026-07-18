import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../lib/asyncHandler.js";
import { HttpError } from "../lib/httpError.js";
import { assertObjectId } from "../lib/mongo.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { Task } from "../models/Task.js";
import { taskSchema } from "../schemas/resourceSchemas.js";

const taskStatusSchema = z.object({
  status: z.enum(["To Do", "In Progress", "Completed"]),
});

export const taskRouter = Router();

taskRouter.use(requireAuth);

taskRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const tasks = await Task.find()
      .populate("assigneeId", "name email program status")
      .populate("groupId", "name track")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ data: tasks });
  }),
);

taskRouter.post(
  "/",
  validateBody(taskSchema),
  asyncHandler(async (req, res) => {
    const task = await Task.create(req.body);
    res.status(201).json({ data: task });
  }),
);

taskRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const task = await Task.findById(req.params.id)
      .populate("assigneeId", "name email program status")
      .populate("groupId", "name track")
      .lean();

    if (!task) {
      throw new HttpError(404, "Task not found");
    }

    res.json({ data: task });
  }),
);

taskRouter.put(
  "/:id",
  validateBody(taskSchema.partial()),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const task = await Task.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).lean();

    if (!task) {
      throw new HttpError(404, "Task not found");
    }

    res.json({ data: task });
  }),
);

taskRouter.patch(
  "/:id/status",
  validateBody(taskStatusSchema),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true },
    ).lean();

    if (!task) {
      throw new HttpError(404, "Task not found");
    }

    res.json({ data: task });
  }),
);

taskRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const task = await Task.findByIdAndDelete(req.params.id).lean();

    if (!task) {
      throw new HttpError(404, "Task not found");
    }

    res.status(204).send();
  }),
);
