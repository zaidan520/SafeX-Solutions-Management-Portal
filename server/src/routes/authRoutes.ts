import bcrypt from "bcryptjs";
import { Router } from "express";
import { asyncHandler } from "../lib/asyncHandler.js";
import { HttpError } from "../lib/httpError.js";
import { requireAuth, requireRole, signToken } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { Mentor } from "../models/Mentor.js";
import { Student } from "../models/Student.js";
import { Teacher } from "../models/Teacher.js";
import { User } from "../models/User.js";
import { bootstrapAdminSchema, createUserSchema, loginSchema } from "../schemas/authSchemas.js";

export const authRouter = Router();

authRouter.post(
  "/bootstrap-super-admin",
  validateBody(bootstrapAdminSchema),
  asyncHandler(async (req, res) => {
    const existingSuperAdmin = await User.exists({ role: "SuperAdmin" });

    if (existingSuperAdmin) {
      throw new HttpError(409, "A Super Admin user already exists");
    }

    const passwordHash = await bcrypt.hash(req.body.password, 12);
    const user = await User.create({
      name: req.body.name,
      email: req.body.email,
      passwordHash,
      role: "SuperAdmin",
      active: true,
    });

    const token = signToken({ id: user.id, role: user.role });
    res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  }),
);

authRouter.post(
  "/bootstrap-admin",
  validateBody(bootstrapAdminSchema),
  asyncHandler(async (req, res) => {
    const existingAdmin = await User.exists({ role: { $in: ["SuperAdmin", "Admin"] } });

    if (existingAdmin) {
      throw new HttpError(409, "An admin user already exists");
    }

    const passwordHash = await bcrypt.hash(req.body.password, 12);
    const user = await User.create({
      name: req.body.name,
      email: req.body.email,
      passwordHash,
      role: "Admin",
      active: true,
    });

    const token = signToken({ id: user.id, role: user.role });
    res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  }),
);

authRouter.post(
  "/create-user",
  requireAuth,
  requireRole("Admin"),
  validateBody(createUserSchema),
  asyncHandler(async (req, res) => {
    const existing = await User.exists({ email: req.body.email.toLowerCase() });

    if (existing) {
      throw new HttpError(409, "A user with this email already exists");
    }

    const passwordHash = await bcrypt.hash(req.body.password, 12);
    const user = await User.create({
      name: req.body.name,
      email: req.body.email,
      passwordHash,
      role: req.body.role,
      active: req.body.active,
    });

    await linkProfileToUser(user.id, user.email, user.role);

    res.status(201).json({
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        active: user.active,
      },
    });
  }),
);

authRouter.post(
  "/login",
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.body.email.toLowerCase() });

    if (!user || !user.active) {
      throw new HttpError(401, "Invalid email or password");
    }

    const validPassword = await bcrypt.compare(req.body.password, user.passwordHash);

    if (!validPassword) {
      throw new HttpError(401, "Invalid email or password");
    }

    const token = signToken({ id: user.id, role: user.role });
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  }),
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user });
  }),
);

async function linkProfileToUser(userId: string, email: string, role: string) {
  const normalizedEmail = email.toLowerCase();

  if (role === "Mentor") {
    await Mentor.findOneAndUpdate({ email: normalizedEmail }, { userId });
  }

  if (role === "Teacher") {
    await Teacher.findOneAndUpdate({ email: normalizedEmail }, { userId });
  }

  if (role === "Student") {
    await Student.findOneAndUpdate({ email: normalizedEmail }, { userId });
  }
}
