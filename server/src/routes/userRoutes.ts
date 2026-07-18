import bcrypt from "bcryptjs";
import { Router } from "express";
import { asyncHandler } from "../lib/asyncHandler.js";
import { assertObjectId } from "../lib/mongo.js";
import { requireAuth, requireSuperAdmin } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { User } from "../models/User.js";
import {
  userCreateSchema,
  userRoleUpdateSchema,
  userStatusUpdateSchema,
  userUpdateSchema,
} from "../schemas/userSchemas.js";
import { HttpError } from "../lib/httpError.js";

export const userRouter = Router();

userRouter.use(requireAuth, requireSuperAdmin);

userRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const users = await User.find()
      .select("name email role active createdAt")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ data: users });
  }),
);

userRouter.post(
  "/",
  validateBody(userCreateSchema),
  asyncHandler(async (req, res) => {
    const passwordHash = await bcrypt.hash(req.body.password, 12);
    const user = await User.create({ ...req.body, passwordHash });
    const safeUser = await User.findById(user.id).select("-passwordHash").lean();
    res.status(201).json({ data: safeUser });
  }),
);

userRouter.patch(
  "/:id/role",
  validateBody(userRoleUpdateSchema),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const user = await User.findById(req.params.id).select("name email role active createdAt");

    if (!user) {
      throw new HttpError(404, "User not found");
    }

    if (user.id === req.user?.id && user.role === "SuperAdmin" && req.body.role !== "SuperAdmin") {
      throw new HttpError(400, "You cannot remove your own Super Admin role");
    }

    if (user.role === "SuperAdmin" && req.body.role !== "SuperAdmin") {
      await assertNotLastSuperAdmin(user.id);
    }

    user.role = req.body.role;
    await user.save();

    res.json({
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        active: user.active,
        createdAt: user.createdAt,
      },
    });
  }),
);

userRouter.patch(
  "/:id/status",
  validateBody(userStatusUpdateSchema),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const user = await User.findById(req.params.id).select("name email role active createdAt");

    if (!user) {
      throw new HttpError(404, "User not found");
    }

    if (user.id === req.user?.id && !req.body.active) {
      throw new HttpError(400, "You cannot deactivate your own account");
    }

    if (user.role === "SuperAdmin" && !req.body.active) {
      await assertNotLastActiveSuperAdmin(user.id);
    }

    user.active = req.body.active;
    await user.save();

    res.json({
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        active: user.active,
        createdAt: user.createdAt,
      },
    });
  }),
);

userRouter.put(
  "/:id",
  validateBody(userUpdateSchema),
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const update = { ...req.body };
    const existingUser = await User.findById(req.params.id).lean();

    if (!existingUser) {
      throw new HttpError(404, "User not found");
    }

    if (
      existingUser._id.toString() === req.user?.id &&
      existingUser.role === "SuperAdmin" &&
      update.role &&
      update.role !== "SuperAdmin"
    ) {
      throw new HttpError(400, "You cannot remove your own Super Admin role");
    }

    if (existingUser.role === "SuperAdmin" && update.role && update.role !== "SuperAdmin") {
      await assertNotLastSuperAdmin(existingUser._id.toString());
    }

    if (existingUser._id.toString() === req.user?.id && update.active === false) {
      throw new HttpError(400, "You cannot deactivate your own account");
    }

    if (existingUser.role === "SuperAdmin" && update.active === false) {
      await assertNotLastActiveSuperAdmin(existingUser._id.toString());
    }

    if (req.body.password) {
      update.passwordHash = await bcrypt.hash(req.body.password, 12);
      delete update.password;
    }

    const user = await User.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    })
      .select("-passwordHash")
      .lean();

    if (!user) {
      throw new HttpError(404, "User not found");
    }

    res.json({ data: user });
  }),
);

userRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id);
    const user = await User.findById(req.params.id).lean();

    if (!user) {
      throw new HttpError(404, "User not found");
    }

    if (user._id.toString() === req.user?.id) {
      throw new HttpError(400, "You cannot delete your own account");
    }

    if (user.role === "SuperAdmin") {
      await assertNotLastSuperAdmin(user._id.toString());
    }

    await User.findByIdAndDelete(req.params.id).lean();
    res.status(204).send();
  }),
);

async function assertNotLastSuperAdmin(userId: string) {
  const superAdminCount = await User.countDocuments({ role: "SuperAdmin" });

  if (superAdminCount <= 1) {
    throw new HttpError(400, "You cannot remove the last remaining Super Admin");
  }

  const replacement = await User.exists({ role: "SuperAdmin", _id: { $ne: userId } });

  if (!replacement) {
    throw new HttpError(400, "You cannot remove the last remaining Super Admin");
  }
}

async function assertNotLastActiveSuperAdmin(userId: string) {
  const replacement = await User.exists({
    role: "SuperAdmin",
    active: true,
    _id: { $ne: userId },
  });

  if (!replacement) {
    throw new HttpError(400, "You cannot deactivate the last active Super Admin");
  }
}
