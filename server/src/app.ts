import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { corsOrigins } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { announcementRouter } from "./routes/announcementRoutes.js";
import { attendanceRouter } from "./routes/attendanceRoutes.js";
import { authRouter } from "./routes/authRoutes.js";
import { candidateRouter } from "./routes/candidateRoutes.js";
import { groupRouter } from "./routes/groupRoutes.js";
import { mentorRouter } from "./routes/mentorRoutes.js";
import { resultRouter } from "./routes/resultRoutes.js";
import { semesterRouter } from "./routes/semesterRoutes.js";
import { studentRouter } from "./routes/studentRoutes.js";
import { subjectRouter } from "./routes/subjectRoutes.js";
import { taskRouter } from "./routes/taskRoutes.js";
import { teacherRouter } from "./routes/teacherRoutes.js";
import { transcriptRouter } from "./routes/transcriptRoutes.js";
import { userRouter } from "./routes/userRoutes.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }

        callback(new Error("Origin is not allowed by CORS"));
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(morgan("dev"));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "SafeX Solutions API" });
  });

  app.use("/api/auth", authRouter);
  app.use("/api/users", userRouter);
  app.use("/api/candidates", candidateRouter);
  app.use("/api/groups", groupRouter);
  app.use("/api/tasks", taskRouter);
  app.use("/api/announcements", announcementRouter);
  app.use("/api/mentors", mentorRouter);
  app.use("/api/teachers", teacherRouter);
  app.use("/api/students", studentRouter);
  app.use("/api/semesters", semesterRouter);
  app.use("/api/subjects", subjectRouter);
  app.use("/api/attendance", attendanceRouter);
  app.use("/api/results", resultRouter);
  app.use("/api/transcripts", transcriptRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
