import { Router } from "express";
import { asyncHandler } from "../lib/asyncHandler.js";
import { createTranscriptPdf } from "../lib/generateTranscript.js";
import { assertObjectId } from "../lib/mongo.js";
import { getStudentProfileForUser } from "../lib/roleProfiles.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

export const transcriptRouter = Router();

transcriptRouter.use(requireAuth, requireRole("Admin", "Student"));

transcriptRouter.get(
  "/:studentId",
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.studentId);
    let studentId = req.params.studentId;

    if (req.user?.role === "Student") {
      const student = await getStudentProfileForUser(req.user.id);
      studentId = student._id.toString();
    }

    const pdf = await createTranscriptPdf(studentId);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="safex-transcript-${studentId}.pdf"`);
    res.send(pdf);
  }),
);
