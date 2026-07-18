import mongoose from "mongoose";
import { HttpError } from "./httpError.js";

export function assertObjectId(id: string) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new HttpError(400, "Invalid resource id");
  }
}

export function toObjectId(id: string) {
  assertObjectId(id);
  return new mongoose.Types.ObjectId(id);
}
