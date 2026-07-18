import { z } from "zod";

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid MongoDB ObjectId");
export const optionalObjectId = z.union([objectId, z.literal("")]).optional();

export function emptyStringToUndefined(value: unknown) {
  return value === "" ? undefined : value;
}
