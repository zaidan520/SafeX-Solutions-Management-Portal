import { z } from "zod";

export const userCreateSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["SuperAdmin", "Admin", "Mentor", "Teacher", "Student"]),
  active: z.boolean().default(true),
});

export const userUpdateSchema = userCreateSchema
  .omit({ password: true })
  .extend({ password: z.string().min(8).optional() })
  .partial();

export const userRoleUpdateSchema = z.object({
  role: z.enum(["SuperAdmin", "Admin", "Mentor", "Teacher", "Student"]),
});

export const userStatusUpdateSchema = z.object({
  active: z.boolean(),
});

