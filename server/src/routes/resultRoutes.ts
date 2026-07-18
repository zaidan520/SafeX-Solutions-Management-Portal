import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../lib/asyncHandler.js";
import { getStudentResults } from "../lib/generateTranscript.js";
import { HttpError } from "../lib/httpError.js";
import { assertObjectId } from "../lib/mongo.js";
import { getStudentProfileForUser } from "../lib/roleProfiles.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { Result } from "../models/Result.js";
import { resultSchema } from "../schemas/resourceSchemas.js";

const resultQuerySchema = z.object({
  studentId: z.string().optional(),
});

export const resultRouter = Router();

resultRouter.use(requireAuth, requireRole("Admin", "Student"));

resultRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const query = resultQuerySchema.parse(req.query);
    let studentId = query.studentId;

    if (req.user?.role === "Student") {
      const student = await getStudentProfileForUser(req.user.id);
      studentId = student._id.toString();
    }

    if (!studentId) {
      throw new HttpError(400, "studentId is required");
    }

    assertObjectId(studentId);
    const data = await getStudentResults(studentId);
    res.json({ data });
  }),
);

resultRouter.post(
  "/",
  requireRole("Admin"),
  validateBody(resultSchema),
  asyncHandler(async (req, res) => {
    const result = await Result.findOneAndUpdate(
      {
        studentId: req.body.studentId,
        semesterId: req.body.semesterId,
        subjectId: req.body.subjectId,
      },
      { $set: req.body },
      { new: true, runValidators: true, upsert: true },
    ).lean();
    res.status(201).json({ data: result });
  }),
);

resultRouter.put(
  "/:id",
  requireRole("Admin"),
  validateBody(resultSchema.partial()),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const result = await Result.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).lean();

    if (!result) {
      throw new HttpError(404, "Result not found");
    }

    res.json({ data: result });
  }),
);

resultRouter.delete(
  "/:id",
  requireRole("Admin"),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const result = await Result.findByIdAndDelete(req.params.id).lean();

    if (!result) {
      throw new HttpError(404, "Result not found");
    }

    res.status(204).send();
  }),
);
