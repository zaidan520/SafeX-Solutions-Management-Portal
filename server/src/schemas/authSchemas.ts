import { z } from "zod";

export const appRoleSchema = z.enum(["SuperAdmin", "Admin", "Mentor", "Teacher", "Student"]);
export const adminManagedRoleSchema = z.enum(["Admin", "Mentor", "Teacher", "Student"]);

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const bootstrapAdminSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
});

export const createUserSchema = bootstrapAdminSchema.extend({
  role: adminManagedRoleSchema,
  active: z.boolean().default(true),
});
